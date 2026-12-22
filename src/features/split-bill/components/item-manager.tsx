import { useState } from 'react';
import type { Person, SplitItem, Currency } from '../types';
import { NumberInput } from './number-input';
import { MAX_PRICE, MAX_QUANTITY, formatMoney, splitEvenly, toMinor } from '../lib/split-math';

interface ItemManagerProps {
    people: Person[];
    items: SplitItem[];
    currency: Currency;
    onAddItem: (item: Omit<SplitItem, 'id'>) => void;
    onUpdateItem: (id: string, updates: Partial<SplitItem>) => void;
    onRemoveItem: (id: string) => void;
    onTogglePerson: (itemId: string, personId: string) => void;
    onToggleAllPeople: (itemId: string, selectAll: boolean) => void;
}

export function ItemManager({
    people,
    items,
    currency,
    onAddItem,
    onUpdateItem,
    onRemoveItem,
    onTogglePerson,
    onToggleAllPeople,
}: ItemManagerProps) {
    const [newItem, setNewItem] = useState({ name: '', price: '', quantity: 1 });

    const newPrice = Number(newItem.price);
    const canAdd =
        newItem.name.trim() !== '' &&
        newItem.price !== '' &&
        newPrice >= 0 &&
        newPrice <= MAX_PRICE &&
        newItem.quantity >= 1;

    const handleAdd = () => {
        if (!canAdd) return;

        onAddItem({
            name: newItem.name.trim(),
            price: newPrice,
            quantity: newItem.quantity,
            splitAmong: people.map((p) => p.id), // Default split among all people currently added
        });

        setNewItem({ name: '', price: '', quantity: 1 });
    };

    const perPersonLabel = (item: SplitItem) => {
        const lineTotal = toMinor(item.price * item.quantity, currency.decimals);
        const shares = splitEvenly(lineTotal, item.splitAmong.length);
        const uneven = shares[0] !== shares[shares.length - 1];
        return `${uneven ? 'about ' : ''}${formatMoney(shares[0], currency)} / person`;
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleAdd();
        }
    };

    return (
        <section>
            <h2 className="text-xl font-semibold text-ink">Items ({items.length})</h2>

            <div className="mt-3 grid grid-cols-[5rem_1fr] items-end gap-3 sm:grid-cols-[minmax(12rem,1fr)_5rem_9rem_auto] min-[54rem]:grid-cols-[5rem_1fr_auto] xl:grid-cols-[1fr_5rem_9rem_auto]">
                <label className="col-span-2 font-medium text-ink sm:col-span-1 min-[54rem]:col-span-3 xl:col-span-1">
                    Item name
                    <input
                        id="new-item-name"
                        type="text"
                        maxLength={80}
                        placeholder="e.g. Pizza Margarita"
                        value={newItem.name}
                        onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                        onKeyDown={handleKeyDown}
                        className="field mt-1 font-normal"
                    />
                </label>
                <label className="font-medium text-ink">
                    Qty
                    <input
                        id="new-item-qty"
                        type="number"
                        min="1"
                        max={MAX_QUANTITY}
                        placeholder="1"
                        value={newItem.quantity === 0 ? '' : newItem.quantity}
                        onChange={(e) =>
                            setNewItem({
                                ...newItem,
                                quantity: Math.min(Math.max(parseInt(e.target.value, 10) || 0, 0), MAX_QUANTITY),
                            })
                        }
                        onKeyDown={handleKeyDown}
                        className="field mt-1 font-normal"
                    />
                </label>
                <label className="font-medium text-ink">
                    Price ({currency.symbol})
                    <input
                        id="new-item-price"
                        type="number"
                        min="0"
                        max={MAX_PRICE}
                        step="any"
                        placeholder="0"
                        value={newItem.price}
                        onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                        onKeyDown={handleKeyDown}
                        className="field mt-1 font-normal"
                    />
                </label>
                <button
                    type="button"
                    onClick={handleAdd}
                    disabled={!canAdd}
                    className="btn-secondary col-span-2 sm:col-span-1"
                >
                    Add item
                </button>
            </div>
            <p className="mt-2 text-gray-600">The price is for one, multiplied by the quantity</p>

            <ol>
                {items.map((item, index) => (
                    <li key={item.id} className="border-t-2 border-dashed border-gray-300 py-3 first:mt-3">
                        <div className="flex flex-wrap items-center gap-2">
                            <input
                                aria-label={`Name of item ${index + 1}`}
                                maxLength={80}
                                value={item.name}
                                onChange={(e) => onUpdateItem(item.id, { name: e.target.value })}
                                className="field min-w-40 flex-1 font-semibold"
                            />
                            <NumberInput
                                aria-label={`Quantity of item ${index + 1}`}
                                value={item.quantity}
                                min={1}
                                max={MAX_QUANTITY}
                                integer
                                onValueChange={(quantity) => onUpdateItem(item.id, { quantity })}
                                className="field w-20!"
                            />
                            <span aria-hidden="true" className="text-gray-600">
                                × {currency.symbol}
                            </span>
                            <NumberInput
                                aria-label={`Unit price of item ${index + 1}`}
                                value={item.price}
                                max={MAX_PRICE}
                                placeholder="0"
                                onValueChange={(price) => onUpdateItem(item.id, { price })}
                                className="field w-32!"
                            />
                            <button
                                type="button"
                                onClick={() => onRemoveItem(item.id)}
                                aria-label={`Remove item ${index + 1}`}
                                className="link-action"
                            >
                                Remove
                            </button>
                        </div>

                        {people.length === 0 ? (
                            <p className="mt-2 text-gray-600">Add people to assign this item</p>
                        ) : (
                            <div className="mt-1 flex flex-wrap items-center gap-x-5 text-ink">
                                <span className="text-gray-600">Split among</span>
                                {people.map((person) => (
                                    <label key={person.id} className="flex min-h-11 cursor-pointer items-center gap-2">
                                        <input
                                            type="checkbox"
                                            checked={item.splitAmong.includes(person.id)}
                                            onChange={() => onTogglePerson(item.id, person.id)}
                                            className="size-[1.125rem] accent-primary"
                                        />
                                        <span className="max-w-40 truncate">{person.name}</span>
                                    </label>
                                ))}
                                <button
                                    type="button"
                                    className="link-action"
                                    onClick={() => onToggleAllPeople(item.id, true)}
                                >
                                    All
                                </button>
                                <button
                                    type="button"
                                    className="link-action"
                                    onClick={() => onToggleAllPeople(item.id, false)}
                                >
                                    None
                                </button>
                                {item.splitAmong.length > 0 ? (
                                    <span className="ml-auto font-medium">{perPersonLabel(item)}</span>
                                ) : (
                                    <span className="ml-auto font-medium text-error-600">Unassigned</span>
                                )}
                            </div>
                        )}
                    </li>
                ))}
            </ol>
        </section>
    );
}
