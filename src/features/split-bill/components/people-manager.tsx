import { useState } from 'react';
import type { Person } from '../types';

interface PeopleManagerProps {
    people: Person[];
    onAddPerson: (name: string) => void;
    onRemovePerson: (id: string) => void;
}

export function PeopleManager({ people, onAddPerson, onRemovePerson }: PeopleManagerProps) {
    const [nameInput, setNameInput] = useState('');

    const handleAdd = () => {
        if (nameInput.trim()) {
            onAddPerson(nameInput);
            setNameInput('');
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleAdd();
        }
    };

    return (
        <section>
            <h2 className="text-xl font-semibold text-ink">People sharing ({people.length})</h2>
            <div className="mt-3 flex max-w-md gap-2">
                <input
                    type="text"
                    aria-label="Person's name"
                    maxLength={60}
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="e.g. Alice"
                    className="field min-w-0 flex-1"
                />
                <button type="button" onClick={handleAdd} disabled={!nameInput.trim()} className="btn-secondary">
                    Add
                </button>
            </div>
            <ul className="flex flex-wrap gap-x-6">
                {people.map((person) => (
                    <li key={person.id} className="flex items-center gap-2 text-ink">
                        <span className="max-w-40 truncate font-semibold">{person.name}</span>
                        <button
                            type="button"
                            aria-label={`Remove ${person.name}`}
                            onClick={() => onRemovePerson(person.id)}
                            className="link-action"
                        >
                            Remove
                        </button>
                    </li>
                ))}
            </ul>
        </section>
    );
}
