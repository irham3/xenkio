'use client';

// Component for highlighting character differences
export const DiffHighlight = ({ sVal, tVal }: { sVal: string; tVal: string }) => {
    if (!sVal || !tVal || sVal === tVal) return <span>{tVal}</span>;

    // Smart and simple diff using common prefix/suffix
    let start = 0;
    while (start < sVal.length && start < tVal.length && sVal[start] === tVal[start]) {
        start++;
    }

    let endS = sVal.length - 1;
    let endT = tVal.length - 1;
    while (endS >= start && endT >= start && sVal[endS] === tVal[endT]) {
        endS--;
        endT--;
    }

    const prefix = tVal.substring(0, start);
    const middle = tVal.substring(start, endT + 1);
    const suffix = tVal.substring(endT + 1);

    return (
        <span className="inline-flex flex-wrap">
            <span>{prefix}</span>
            {middle && (
                <span className="bg-error-500/30 text-red-900 border-b-2 border-error-500 rounded-sm">{middle}</span>
            )}
            <span>{suffix}</span>
        </span>
    );
};
