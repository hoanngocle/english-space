const luaLexemes =
    /--\[(=*)\[[\s\S]*?\]\1\]|--[^\r\n]*|\[(=*)\[[\s\S]*?\]\2\]|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'/gu;
const itemClass = /\bItem:GetClass\s*\(\s*(['"])([\w-]+)\1\s*\)/gu;
const itemId = /\btbItemId\s*=\s*\{\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*[,}]/giu;
const effectCall =
    /\b(?:me|pPlayer)\s*[.:]\s*(AddBindCoin|AddBindMoney|AddExp|AddMoney|AddCoin|AddSkillState)\s*\(([^\r\n;]*)/gu;
const effects = {
    AddBindCoin: ['Đồng khóa', 'đồng'],
    AddBindMoney: ['Bạc khóa', 'bạc'],
    AddExp: ['Kinh nghiệm', 'EXP'],
    AddMoney: ['Bạc', 'bạc'],
    AddCoin: ['Đồng', 'đồng'],
    AddSkillState: ['Mã hiệu ứng kỹ năng', null],
};

export function readItemLua(text, file) {
    const withStrings = text.replace(luaLexemes, (token) =>
        token.startsWith('--') ? token.replace(/[^\r\n]/gu, ' ') : token,
    );
    const code = withStrings.replace(luaLexemes, (token) => token.replace(/[^\r\n]/gu, ' '));
    const classes = new Set(
        Array.from(withStrings.matchAll(itemClass), (match) =>
            code.startsWith('Item:GetClass', match.index) ? match[2].toLowerCase() : null,
        ).filter(Boolean),
    );
    if (classes.size !== 1) return null;

    const ids = new Set(Array.from(code.matchAll(itemId), (match) => match.slice(1, 5).join(',')));
    if (ids.size > 1) return null;

    const facts = [];
    for (const match of code.matchAll(effectCall)) {
        const [label, unit] = effects[match[1]];
        const endsAt = match[1] === 'AddSkillState' ? match[2].indexOf(',') : match[2].indexOf(')');
        const argument = endsAt < 0 ? '' : match[2].slice(0, endsAt).trim();
        const value = /^-?\d+$/u.test(argument) && Number.isSafeInteger(Number(argument)) ? Number(argument) : null;
        facts.push({
            label,
            value,
            unit,
            condition: 'Khi script thực hiện hiệu ứng',
            source: { file, line: code.slice(0, match.index).split('\n').length },
        });
    }

    return { itemClass: [...classes][0], code: [...ids][0] ?? null, facts };
}
