import { useState, useEffect } from 'react';
import { generateHmac, HmacAlgorithm, HmacResult, KeyEncoding, OutputFormat } from '../lib/hmac-utils';

export function useHmacGenerator() {
    const [message, setMessage] = useState('');
    const [secret, setSecret] = useState('');
    const [algorithm, setAlgorithm] = useState<HmacAlgorithm>('SHA256');
    const [format, setFormat] = useState<OutputFormat>('Hex');
    const [keyEncoding, setKeyEncoding] = useState<KeyEncoding>('Text');
    const [expected, setExpected] = useState('');
    const [isSecretVisible, setIsSecretVisible] = useState(false);
    const [result, setResult] = useState<HmacResult>({ signature: '' });

    useEffect(() => {
        let stale = false;
        generateHmac(message, secret, algorithm, format, keyEncoding).then((next) => {
            if (!stale) setResult(next);
        });
        return () => {
            stale = true;
        };
    }, [message, secret, algorithm, format, keyEncoding]);

    const toggleSecretVisibility = () => setIsSecretVisible(!isSecretVisible);

    const reset = () => {
        setMessage('');
        setSecret('');
        setAlgorithm('SHA256');
        setFormat('Hex');
        setKeyEncoding('Text');
        setExpected('');
    };

    return {
        message,
        setMessage,
        secret,
        setSecret,
        algorithm,
        setAlgorithm,
        format,
        setFormat,
        keyEncoding,
        setKeyEncoding,
        expected,
        setExpected,
        isSecretVisible,
        toggleSecretVisibility,
        result,
        reset,
    };
}
