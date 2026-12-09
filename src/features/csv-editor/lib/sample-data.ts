/**
 * Two related sample files for trying the tool: customers and their orders. Made on the page, with a
 * few untidy cells on purpose (spaces, a repeated row, an "N/A" quantity, missing cities) so the
 * clean-up steps have something to fix.
 */
export function sampleFiles(): { name: string; text: string }[] {
    let seed = 20261210;
    const random = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
    };
    const pick = <T>(items: readonly T[]) => items[Math.floor(random() * items.length)];

    const first = [
        'Ana',
        'Budi',
        'Chen',
        'Dewi',
        'Elif',
        'Farah',
        'Gita',
        'Hana',
        'Ivan',
        'Joko',
        'Kai',
        'Lina',
        'Maya',
        'Nadia',
        'Omar',
        'Putri',
        'Rizal',
        'Sari',
        'Tomas',
        'Yuki',
    ];
    const last = [
        'Santoso',
        'Wijaya',
        'Lim',
        'Kurnia',
        'Demir',
        'Rahman',
        'Pratama',
        'Sato',
        'Novak',
        'Hidayat',
        'Tan',
        'Silva',
        'Lestari',
        'Haddad',
        'Nugroho',
    ];
    const places = [
        ['Jakarta', 'Indonesia'],
        ['Bandung', 'Indonesia'],
        ['Surabaya', 'Indonesia'],
        ['Singapore', 'Singapore'],
        ['Kuala Lumpur', 'Malaysia'],
        ['Osaka', 'Japan'],
        ['Rotterdam', 'Netherlands'],
        ['Izmir', 'Turkey'],
    ] as const;
    const products = [
        ['Notebook A5', 4.5],
        ['Gel pen, black', 1.2],
        ['Desk lamp', 24],
        ['Paper clips (100)', 2.75],
        ['Stapler', 9.9],
        ['Monitor stand', 32],
        ['Sticky notes "neon"', 3.4],
        ['Cable organiser', 6.5],
    ] as const;
    const statuses = ['paid', 'paid', 'paid', 'shipped', 'refunded'];
    const date = (start: number, days: number) =>
        new Date(Date.UTC(2026, 0, 1) + (start + Math.floor(random() * days)) * 86400000).toISOString().slice(0, 10);
    const quote = (text: string) => (/[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text);

    const customers = ['customer_id,name,city,country,signed_up'];
    for (let id = 1; id <= 120; id++) {
        const [city, country] = pick(places);
        const name = `${pick(first)} ${pick(last)}`;
        customers.push(
            [id, id % 17 === 0 ? ` ${name}  ` : name, id % 23 === 0 ? '' : city, country, date(-400, 380)]
                .map(String)
                .map(quote)
                .join(','),
        );
    }

    const orders = ['order_id,customer_id,product,quantity,unit_price,ordered_at,status'];
    for (let id = 1; id <= 3000; id++) {
        const [product, price] = pick(products);
        const quantity = id % 211 === 0 ? 'N/A' : String(1 + Math.floor(random() * 6));
        const row = [
            10000 + id,
            1 + Math.floor(random() * 120),
            product,
            quantity,
            price.toFixed(2),
            date(0, 340),
            pick(statuses),
        ];
        const line = row.map(String).map(quote).join(',');
        orders.push(line);
        if (id % 500 === 0) orders.push(line);
    }
    return [
        { name: 'customers.csv', text: customers.join('\n') + '\n' },
        { name: 'orders.csv', text: orders.join('\n') + '\n' },
    ];
}
