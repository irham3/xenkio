// Hash Generator works offline and matches the FIPS 180-4 SHA-256 test vector for "abc".
const flow = async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/hash-generator`);
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload();

    await page.getByPlaceholder('Type something to hash...').fill('abc');
    await page.getByRole('button', { name: 'Generate hash' }).click();
    const digest = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
    check(
        'SHA-256 of "abc"',
        await page
            .getByText(digest)
            .first()
            .waitFor({ timeout: 10_000 })
            .then(
                () => true,
                () => false,
            ),
    );
};

export default flow;
