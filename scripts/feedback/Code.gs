// Bind this script to a private Google spreadsheet. Run setup once as the owner.
function setup() {
    const book = SpreadsheetApp.getActiveSpreadsheet();
    const owner = Session.getEffectiveUser().getEmail();
    if (!owner) throw new Error('Run setup as the spreadsheet owner.');
    PropertiesService.getScriptProperties().setProperties({ BOOK_ID: book.getId(), NOTIFY_EMAIL: owner });
    const sheet = book.getSheetByName('Feedback') || book.insertSheet('Feedback');
    if (!sheet.getLastRow()) {
        sheet.appendRow(['ID', 'Received', 'Status', 'Type', 'Tool', 'Message', 'Email', 'Device', 'Notification']);
        sheet.setFrozenRows(1);
    }
    MailApp.getRemainingDailyQuota();
}

function receipt(success) {
    return ContentService.createTextOutput(JSON.stringify({ success })).setMimeType(ContentService.MimeType.JSON);
}

function doPost(event) {
    const lock = LockService.getScriptLock();
    try {
        if (event.postData.length > 24000) return receipt(false);
        const data = JSON.parse(event.postData.contents);
        const validText = (value, max) => typeof value === 'string' && value.length <= max;
        if (data.source !== 'xenkio_web' || !validText(data.id, 32) || !/^[a-f0-9]{32}$/.test(data.id) ||
            !['Bug', 'Idea', 'General'].includes(data.category) ||
            !validText(data.feedback, 2000) || data.feedback.trim().length < 2 ||
            !validText(data.tool, 160) || !validText(data.device, 80) ||
            !validText(data.email, 254) || (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))) {
            return receipt(false);
        }
        if (!lock.tryLock(5000)) return receipt(false);
        const props = PropertiesService.getScriptProperties();
        const book = SpreadsheetApp.openById(props.getProperty('BOOK_ID'));
        const sheet = book.getSheetByName('Feedback');
        if (sheet.getRange(1, 1, sheet.getLastRow(), 1).createTextFinder(data.id).matchEntireCell(true).findNext()) {
            return receipt(true);
        }
        const cache = CacheService.getScriptCache();
        const minute = 'writes-' + Math.floor(Date.now() / 60000);
        const count = Number(cache.get(minute) || 0);
        if (count >= 30) return receipt(false);
        cache.put(minute, String(count + 1), 120);
        // Force user input to text so spreadsheet formulas never run.
        const text = value => value ? "'" + value : '';
        sheet.appendRow([text(data.id), new Date(), 'New', data.category, text(data.tool),
            text(data.feedback), text(data.email), text(data.device), 'Pending']);
        SpreadsheetApp.flush();
        const row = sheet.getLastRow();
        lock.releaseLock();
        try {
            const owner = props.getProperty('NOTIFY_EMAIL');
            let status = 'Quota reached';
            if (owner && MailApp.getRemainingDailyQuota() > 0) {
                const link = book.getUrl() + '#gid=' + sheet.getSheetId() + '&range=B' + row + ':I' + row;
                MailApp.sendEmail(owner, 'Xenkio feedback · ' + data.category + ' #' + row,
                    'New feedback is ready to review in your private sheet.\n\n' + link);
                status = 'Sent';
            }
            sheet.getRange(row, 9).setValue(owner ? status : 'Missing recipient');
        } catch {
            console.warn('Feedback saved. Check email permissions and quota.');
            try {
                sheet.getRange(row, 9).setValue('Unconfirmed');
            } catch {
                console.warn('Could not update the notification status.');
            }
        }
        return receipt(true);
    } catch {
        return receipt(false);
    } finally {
        if (lock.hasLock()) lock.releaseLock();
    }
}
