const find = (selector) => document.querySelector(selector);
const dialogs = [...document.querySelectorAll('dialog')];
const narrow = matchMedia('(max-width: 800px)');
const sidePanel = (dialog) => ['hero', 'bag', 'power'].includes(dialog.id);
const openPanels = () => dialogs.filter((dialog) => dialog.open);
const triggers = new Map();

function openPanel(id, trigger = document.activeElement) {
    const panel = document.getElementById(id);
    if (panel.open) {
        panel.focus();
        return;
    }
    const paired = sidePanel(panel) && !narrow.matches;
    for (const other of openPanels()) {
        if (!paired || !sidePanel(other) || (id !== 'hero' && other.id !== 'hero')) other.close();
    }
    triggers.set(panel, trigger);
    if (paired) panel.show();
    else panel.showModal();
    panel.querySelector('.close').focus();
}

for (const panel of dialogs) {
    const close = document.createElement('button');
    close.className = 'close';
    close.textContent = '×';
    close.setAttribute('aria-label', 'Đóng');
    close.onclick = () => {
        panel.close();
        const other = openPanels().at(-1);
        if (other) other.querySelector('.close').focus();
        else triggers.get(panel)?.focus();
    };
    panel.prepend(close);
}

for (const button of document.querySelectorAll('[data-panel]')) {
    button.onclick = () => openPanel(button.dataset.panel, button);
}
narrow.onchange = () => {
    for (const panel of openPanels().filter(sidePanel)) {
        if (panel.matches(':modal') !== narrow.matches) panel.close();
    }
};
const shortcuts = { f1: 'hero', b: 'bag', t: 'realm', c: 'forge', v: 'craft', p: 'shop', m: 'map' };
document.addEventListener('keydown', (event) => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || find('dialog:modal')) return;
    if (event.key === 'Escape') {
        const active = document.activeElement.closest('dialog') ?? openPanels().at(-1);
        active?.querySelector('.close').click();
        return;
    }
    const id = shortcuts[event.key.toLowerCase()];
    if (id) {
        event.preventDefault();
        const panel = document.getElementById(id);
        if (panel.open) panel.querySelector('.close').click();
        else openPanel(id);
    }
});

const equipped = [
    ['Thanh Đồng Thúc Phát', 'Nón', '6327e4b9cd30045d0173', 'Sinh lực +3,04% · Phòng thủ +4,06%'],
    ['Khinh Giáp', 'Áo', '2dbac6d7be54acd30d8e', 'Sinh lực +6,34% · Phòng thủ +6,59%'],
    ['Thô Ma Yêu Đái', 'Yêu đái', '5c7c95a655fc70e5b0e1', 'Sinh lực +4,56% · Phòng thủ +3,04%'],
    ['Thiết Thủ Trạc', 'Hộ uyển', '741e1bf355e6263d435e', 'Tấn công +3,04% · Phòng thủ +3,55%'],
    ['Nam Bố Ngoa', 'Giày', 'c2c2e72bf501194f0769', 'Sinh lực +2,54% · Phòng thủ +4,06%'],
    ['Kiếm Long Ngũ Thái Gia', 'Vũ khí', '31b9ab87dd3aa1b883a0', 'Tấn công +10,14%'],
    ['Đồng Chỉ Hoàn', 'Nhẫn', '934434cb834945ef7da2', 'Tấn công +5,58%'],
    ['Thủy Trích Hạng Liên', 'Dây chuyền', 'f21fa7f483dd9da9fb52', 'Sinh lực +2,03% · Tấn công +4,56%'],
    ['Tân Thủ Phù', 'Hộ thân phù', '9b4d2cdec698bd21680d', 'Sinh lực +3,80% · Phòng thủ +4,06%'],
    ['Lan Hoa Bội', 'Ngọc bội', '04f607201a6415e3aae8', 'Sinh lực +3,04% · Tấn công +2,03%'],
].map(([name, slot, icon, bonus]) => ({ name, slot, icon, bonus, worn: true }));
const setPieces = [
    {
        name: 'Tiêu Dao Đạp Lãng Ngoa',
        slot: 'Giày',
        icon: '8d2c59f3c4d836e9f15f',
        bonus: 'Sinh lực +3,40% · Phòng thủ +5,44%',
    },
    {
        name: 'Tiêu Dao Nộ Long Hộ Uyển',
        slot: 'Hộ uyển',
        icon: 'b91ab3c1f4ed8564301c',
        bonus: 'Tấn công +4,08% · Phòng thủ +4,76%',
    },
    {
        name: 'Tiêu Dao Hỏa Vân Bội',
        slot: 'Ngọc bội',
        icon: '7ee0fb394ef81989b4a5',
        bonus: 'Sinh lực +4,08% · Tấn công +2,72%',
    },
].map((piece) => ({ ...piece, set: true }));
const items = [
    {
        name: 'Huyền Tinh',
        icon: 'gem',
        group: 'Nguyên liệu',
        description: 'Cấp 1 · Dùng để cường hóa trang bị.',
        count: 3,
    },
    {
        name: 'Đan Đột Phá',
        icon: 'pill',
        group: 'Tiêu hao',
        description: 'Dùng khi đột phá sang cảnh giới tiếp theo.',
        count: 1,
    },
    ...setPieces,
    { name: 'Khinh Giáp', slot: 'Áo', icon: '2dbac6d7be54acd30d8e', bonus: 'Sinh lực +6,09% · Phòng thủ +6,34%' },
    { name: 'Đơn đao', slot: 'Vũ khí', icon: 'acf459cba362102d951e', bonus: 'Tấn công +9,75%' },
    { name: 'Nhược Thủy Lạp', slot: 'Nón', icon: 'fefa1382d3aa03d4ee38', bonus: 'Sinh lực +2,93% · Phòng thủ +3,90%' },
    {
        name: 'Huân Y Hương Nang',
        slot: 'Ngọc bội',
        icon: '8b9658c3cc8210e79068',
        bonus: 'Sinh lực +2,93% · Tấn công +1,95%',
    },
    {
        name: 'Thỏi đồng',
        icon: 'e22ddfcdf8ada3e8784b',
        group: 'Nguyên liệu',
        description: 'Nguyên liệu đã gia công.',
        count: 8,
    },
    { name: 'Trọng Mộc Côn', slot: 'Vũ khí', icon: 'e40c59a5aada161357b0', bonus: 'Tấn công +9,75%' },
    {
        name: 'Khinh Sa Ngọc Đái',
        slot: 'Nón',
        icon: '10abcf597560b4943abd',
        bonus: 'Sinh lực +2,93% · Phòng thủ +3,90%',
    },
];

function select(button) {
    for (const sibling of button.parentElement.querySelectorAll('button')) {
        sibling.setAttribute('aria-pressed', String(sibling === button));
    }
}
const tip = find('#tooltip');
let inspected;
function hideItem() {
    tip.hidePopover();
    inspected?.removeAttribute('aria-describedby');
    inspected = undefined;
}
function artwork({ icon }) {
    return icon.length === 20
        ? '<img alt="" src="../../public/item-icons/' + icon + '.png">'
        : '<i class="icon ' + icon + '"></i>';
}
function showItem(button, item) {
    hideItem();
    inspected = button;
    button.setAttribute('aria-describedby', 'tooltip');
    const level = item.worn ? 1 : 0;
    const setBonus = item.set
        ? '<h4>Bộ Tiêu Dao (0/3)</h4>' +
          setPieces
              .map((piece) => '<div class="' + (piece === item ? 'current' : '') + '">' + piece.name + '</div>')
              .join('') +
          '<p>2 món · Phòng thủ +4%<br>3 món · Tấn công +4%</p>'
        : '';
    tip.innerHTML =
        '<div class="item-title">' +
        artwork(item) +
        item.name +
        (level ? ' +1' : '') +
        '</div>' +
        (item.slot
            ? '<div class="stars">' +
              (item.set ? '★★★★★' : '★★★') +
              '</div><p>' +
              item.slot +
              ' · ' +
              (item.worn ? 'Đang mặc' : 'Trong túi') +
              '</p>' +
              '<div class="' +
              (item.set ? 'missing' : '') +
              '">Yêu cầu cấp ' +
              (item.set ? 11 : 1) +
              '</div>Bậc trang bị ' +
              (item.set ? 2 : 1) +
              '<h4>Thuộc tính</h4><div class="bonus">' +
              item.bonus.replace(' · ', '<br>') +
              '</div>' +
              setBonus +
              '<h4>Cường hóa (' +
              level +
              '/4)</h4><div>Lần tới cần 1 Huyền Tinh cấp ' +
              (level + 1) +
              '</div><div>Phí ' +
              (level ? 80 : 20) +
              ' Linh Thạch</div>'
            : '<p>' + item.group + ' × ' + item.count + '</p>' + item.description);
    button.closest('dialog').append(tip);
    tip.showPopover();
    const rect = button.getBoundingClientRect();
    const panel = button.closest('dialog').getBoundingClientRect();
    const edge = button.closest('#bag') ? panel.left - tip.offsetWidth - 6 : panel.right + 6;
    const x =
        edge > 5 && edge + tip.offsetWidth < innerWidth
            ? edge
            : rect.right + tip.offsetWidth + 8 < innerWidth
              ? rect.right + 6
              : rect.left - tip.offsetWidth - 6;
    tip.style.left = Math.max(5, x) + 'px';
    tip.style.top = Math.max(5, Math.min(rect.top, innerHeight - tip.offsetHeight - 6)) + 'px';
}
function itemButton(item) {
    const button = document.createElement('button');
    button.className = item.set ? 'rare' : item.slot ? 'piece' : '';
    button.setAttribute('aria-label', item.name + (item.count ? ' × ' + item.count : ''));
    button.innerHTML = artwork(item) + (item.worn ? '<b>+1</b>' : item.count ? '<b>' + item.count + '</b>' : '');
    button.onpointerenter = (e) => {
        if (!narrow.matches && e.pointerType === 'mouse') showItem(button, item);
    };
    button.onpointerleave = (e) => {
        if (!narrow.matches && e.pointerType === 'mouse' && inspected === button) hideItem();
    };
    button.onfocus = () => {
        if (button.matches(':focus-visible')) showItem(button, item);
    };
    button.onblur = () => {
        if (inspected === button) hideItem();
    };
    button.onclick = () => {
        if (button.closest('.slots')) {
            select(button);
            find('.item').textContent = item.name;
        }
        showItem(button, item);
    };
    return button;
}
document.addEventListener('pointerdown', (event) => {
    if (!inspected?.contains(event.target) && !tip.contains(event.target)) hideItem();
});
tip.onmousedown = (event) => event.preventDefault();
tip.onclick = hideItem;
document.addEventListener(
    'keydown',
    (event) => {
        if (event.key === 'Escape' && inspected) {
            event.preventDefault();
            event.stopImmediatePropagation();
            hideItem();
        }
    },
    true,
);
window.addEventListener('resize', hideItem);
for (const panel of dialogs) {
    panel.addEventListener('close', hideItem);
    panel.addEventListener('scroll', hideItem);
}
for (const [i, item] of equipped.entries()) {
    find(i < 5 ? '#left-gear' : '#right-gear').append(itemButton(item));
    const row = find('#power tbody').insertRow();
    row.insertCell().textContent = item.name;
    row.insertCell().textContent = item.bonus
        .replaceAll('Sinh lực', 'SL')
        .replaceAll('Phòng thủ', 'Thủ')
        .replaceAll('Tấn công', 'Công');
    row.insertCell().textContent = '1';
}
for (const piece of setPieces) {
    const button = itemButton(piece);
    button.append(piece.name);
    find('.set-list').append(button);
}
for (const tab of document.querySelectorAll('[data-view]')) {
    tab.onclick = () => {
        select(tab);
        for (const view of document.querySelectorAll('[data-view]')) {
            document.getElementById(view.dataset.view).hidden = view !== tab;
        }
    };
}
function fillBag(category) {
    const grid = find('.slots');
    grid.replaceChildren();
    for (const item of items) {
        if (category === 'Tất cả' || category === (item.group ?? 'Trang bị')) grid.append(itemButton(item));
    }
    find('.item').textContent = grid.childElementCount ? 'Chọn vật phẩm để xem' : 'Chưa có vật phẩm';
    while (grid.childElementCount < 100) grid.append(document.createElement('span'));
}
find('#used').textContent = '(' + items.length + '/100)';
find('#sort').onclick = () => {
    items.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    fillBag(find('.categories [aria-pressed=true]').textContent);
    find('.item').textContent = 'Đã xếp theo tên';
};
fillBag('Tất cả');
for (const button of document.querySelectorAll('.categories button, .wares button')) {
    button.onclick = () => {
        select(button);
        if (button.closest('#bag')) fillBag(button.textContent);
        else find('#shop p').textContent = button.textContent + ' · Chưa chốt danh mục và giá bán.';
    };
}
find('#craft input').oninput = (event) => {
    const input = event.target;
    const valid = input.value && input.validity.valid;
    find('#ore').textContent = valid ? '0 / ' + input.value : 'Nhập từ 1 đến 99';
    find('#cost').textContent = valid ? input.valueAsNumber * 5 : '—';
};

const journal = [];
let channel = 'all';
function renderLog() {
    const lines = journal.filter((line) => channel === 'all' || line.battle).slice(-3);
    find('ol').replaceChildren(
        ...lines.map((line) => {
            const entry = document.createElement('li');
            const label = document.createElement('span');
            label.textContent = line.battle ? '[Chiến đấu] ' : '[Hệ thống] ';
            entry.append(label, line.message);
            return entry;
        }),
    );
}
function log(message, battle = false) {
    journal.push({ message, battle });
    if (journal.length > 30) journal.shift();
    renderLog();
}
for (const button of document.querySelectorAll('[data-log]')) {
    button.onclick = () => {
        select(button);
        channel = button.dataset.log;
        renderLog();
    };
}
log('Đã đến Ngọa Hổ Lĩnh.');
log('Phát hiện Hổ Vàng cấp 1.', true);
log('Chọn Treo săn để bắt đầu.');
find('#elite').onchange = (event) => {
    log(event.target.checked ? 'Đã chọn săn cả tinh anh.' : 'Chỉ săn quái thường.');
};

// This layout sample loops the same five-hit tiger encounter. It never writes rewards.
let timer;
let start;
let wins;
function tick() {
    const seconds = Math.floor((performance.now() - start) / 1000);
    const pad = (value) => String(value).padStart(2, '0');
    find('time').textContent = pad(Math.floor(seconds / 60)) + ':' + pad(seconds % 60);
    const completed = Math.floor(seconds / 5);
    if (completed > wins) {
        wins = completed;
        log('Hạ Hổ Vàng · +1 EXP, +2 Linh Thạch.', true);
    }
}
function startHunt() {
    start = performance.now();
    wins = 0;
    tick();
    timer = setInterval(tick, 250);
    find('main').classList.add('hunting');
    find('#status').textContent = 'Đang săn';
    find('#hunt span').textContent = 'Dừng săn';
    log('Bắt đầu treo săn tại Ngọa Hổ Lĩnh.', true);
}
function stopHunt() {
    clearInterval(timer);
    timer = undefined;
    tick();
    find('main').classList.remove('hunting');
    find('#status').textContent = 'Đã dừng';
    find('#hunt span').textContent = 'Treo săn';
    find('#duration').textContent = find('time').textContent;
    find('#count').textContent = wins;
    find('#xp').textContent = '+' + wins;
    find('#income').textContent = '+' + wins * 2;
    log('Đã dừng treo săn.', true);
    openPanel('summary');
}
find('#hunt').onclick = () => (timer ? stopHunt() : startHunt());
find('#restart').onclick = () => {
    find('#summary').close();
    startHunt();
};
