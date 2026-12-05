// Invoice Generator offline: the downloaded file is a real PDF.
const flow = async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/invoice-generator`);
    await page.waitForTimeout(2000);
    await context.setOffline(true);
    await page.reload();

    const button = page.getByRole('button', { name: 'Download PDF' }).first();
    await button.waitFor();
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 30_000 }), button.click()]);
    const stream = await download.createReadStream();
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    const bytes = Buffer.concat(chunks);
    check(
        'downloaded file starts with %PDF',
        bytes.subarray(0, 4).toString('latin1') === '%PDF',
        `${bytes.length} bytes`,
    );
    check('file name ends with .pdf', download.suggestedFilename().endsWith('.pdf'), download.suggestedFilename());
};

export default flow;
