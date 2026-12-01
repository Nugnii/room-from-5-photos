#!/usr/bin/env python3
"""Сметы семи вариантов из tovary.json -> smeta.xlsx (формулы) и smeta.md. Цены brutto с карточек товара 30.11.2026."""
import json, os

D = os.path.dirname(os.path.abspath(__file__))
J = json.load(open(os.path.join(D, "tovary.json"), encoding="utf-8"))
T, V = J["t"], J["v"]
NAME = {"v1": "Север", "v2": "Фирменный", "v3": "Кафе", "v4": "Сад-трансформер", "v5": "Японди", "v6": "Бар", "v7": "Гостиная"}
PAINT, METOD = {"v2": "стена в тёмно-синий", "v4": "стена в зелёный"}, ("metod_lod", "metod_mik", "metod_pol", "panel", "cokol", "nozki", "ruchki", "petli")
CEN, IK = "https://cennikibudowlane.com.pl/cenniki/malowanie-mieszkan-i-domow/", "https://www.ikea.com/pl/pl/customer-service/services/"
NOT_IN = [
    "Кофемашина: своя.",
    "Логотип на стену («Фирменный»): опубликованной цены не нашёл, нужен запрос в мастерскую.",
    "Сборка мебели и KNOXHULT: самим либо IKEA от 200 zł. Выезды мастеров, крепёж, малярные расходники, удлинители, доставка Komputronik.",
    "Электрика: на потолок ни один вариант ничего не добавляет. Если линия у кухни не держит 5 кВт, спросить арендодателя.",
]
NOTES = [
    "Розетки по фото: на левой стене примерно 2,75 м от двери, на правой 2,9 м, ещё по группе в углах под окном; обмерить.",
    "METOD («Фирменный», «Сад») собрать в планировщике IKEA до заказа: подтвердить, что LAGAN встаёт в этот шкаф. Цена шкафа-стены — сумма шкафов, панели, цоколя, ножек, ручек и петель.",
    "Краска: цвет банки отличается от логотипа, колеровку под #1B245F спросить в OBI.",
    "Дешевле в «Фирменном»: стулья IKEA KRYLBO синие по 299 zł (есть в Гданьске) вместо Flavio-1 по 477 zł, минус 1 068 zł за шесть.",
]


def lines(v):
    out = {}
    for sec, rows in V[v].items():
        for c, q in rows: out.setdefault(sec, {}); out[sec][c] = out[sec].get(c, 0) + q
    return out


def goods(v): return sum(T[c][2] * q for s in lines(v).values() for c, q in s.items())


def works(v):
    w = [("Доставка IKEA с заносом", 119, 119, "«od 119 zł», точная сумма — в корзине", IK + "delivery/")]
    if v in PAINT: w.append((f"Покраска: {PAINT[v]}, 12,3 м² в два слоя", 575, 832, "12,3 м² × (30–40 + 8–15) zł netto + VAT 23 %", CEN))
    base = sum(T[c][2] * q for s in lines(v).values() for c, q in s.items() if c in METOD)
    if base: w.append(("Сборка METOD, IKEA", round(base * .15), round(base * .15), f"15 % от {zl(base)} zł, выезд отдельно", IK + "assembly/"))
    return w


def zl(x): return f"{x:,.2f}".replace(",", " ").replace(".", ",").replace(",00", "")


def itog(v): g, w = goods(v), works(v); return g, sum(x[1] for x in w), sum(x[2] for x in w)


def md():
    o = ["# Сметы переговорной: семь вариантов", "", "_Актуально на 30.11.2026._ Собирает [`smeta.py`](smeta.py) из [`tovary.json`](tovary.json), руками не править; для работы — [`smeta.xlsx`](smeta.xlsx).", "",
         "**Источники.** Карточки товаров в магазинах (ссылка у каждой строки), цены brutto на 30.11.2026, 21:40–23:00. Наличие в IKEA Гданьск и OBI Złota Karczma — со страницы товара. Расценка покраски — городская строка cennikibudowlane.com.pl, сборка и доставка — прайс IKEA.", "",
         "| Вариант | Товары | Работы и доставка | Вместе, примерно | Согласие арендодателя |", "|---|---|---|---|---|"]
    for v in V:
        g, a, b = itog(v); o.append(f"| {NAME[v]} | {zl(round(g))} zł | {a}–{b} zł | {zl(round(g + a, -2))}–{zl(round(g + b, -2))} zł | {'покраска' + (', место логотипа' if v == 'v2' else '') if v in PAINT else 'не нужно'} |".replace(f"{a}–{b} zł", f"{a} zł" if a == b else f"{a}–{b} zł").replace(f"{zl(round(g + a, -2))}–{zl(round(g + b, -2))}", zl(round(g + a, -2)) if round(g + a, -2) == round(g + b, -2) else f"{zl(round(g + a, -2))}–{zl(round(g + b, -2))}"))
    for v in V:
        o += ["", f"## {NAME[v]}: товары {zl(goods(v))} zł"]
        for sec, rows in lines(v).items():
            o += ["", f"**{sec}: {zl(sum(T[c][2] * q for c, q in rows.items()))} zł**", "", "| Что | Шт. | Цена | Сумма | Где | Наличие |", "|---|---|---|---|---|---|"]
            o += [f"| [{T[c][0]}]({T[c][5]}) | {q} | {zl(T[c][2])} | {zl(T[c][2] * q)} | {T[c][3]} | {T[c][4]} |" for c, q in rows.items()]
        o += ["", "**Работы и доставка:** " + "; ".join(f"{n} — {a if a == b else f'{a}–{b}'} zł ({h})" for n, a, b, h, _ in works(v)) + "."]
    return "\n".join(o + ["", "## Не вошло", ""] + [f"- {x}" for x in NOT_IN] + ["", "## Что важно знать", ""] + [f"- {x}" for x in NOTES] + [""])


def xlsx(path):
    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Font, PatternFill
    wb = Workbook(); B, H, G, L, M = Font(bold=True), PatternFill("solid", fgColor="1B245F"), PatternFill("solid", fgColor="E8EDF5"), Font(color="0563C1", underline="single"), '#,##0.00 "zł"'
    def head(ws, row, vals):
        for k, x in enumerate(vals, 1): c = ws.cell(row, k, x); c.font = Font(bold=True, color="FFFFFF"); c.fill = H; c.alignment = Alignment(wrap_text=True, vertical="top")
    def link(c, u): c.value = "открыть"; c.hyperlink = u; c.font = L
    def page(ws, widths):
        for c, w in zip("ABCDEFGH", widths): ws.column_dimensions[c].width = w
        ws.page_setup.orientation = "landscape"; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0; ws.sheet_properties.pageSetUpPr.fitToPage = True
    main = wb.active; main.title = "Сравнение"; pr = wb.create_sheet("Цены"); cell = {}
    head(pr, 1, ["Что", "Размер", "Цена, brutto", "Где", "Наличие 30.11.2026", "Ссылка"])
    for r, (c, (n, dm, p, s, a, u)) in enumerate(T.items(), 2):
        for k, x in enumerate((n, dm, p, s, a), 1): pr.cell(r, k, x)
        pr.cell(r, 3).number_format = M; link(pr.cell(r, 6), u); cell[c] = r
    page(pr, (60, 30, 14, 22, 44, 11)); pr.freeze_panes = "A2"; res = {}
    for v in V:
        ws = wb.create_sheet(NAME[v]); ws["A1"] = f"{NAME[v]}: смета, цены brutto на 30.11.2026. Цены правятся на листе «Цены»."; ws["A1"].font = Font(bold=True, size=13)
        head(ws, 3, ["Что", "Шт.", "Цена", "Сумма", "Где", "Наличие", "Ссылка"]); r, subs = 4, []
        for sec, rows in lines(v).items():
            h = r; ws.cell(r, 1, sec); r += 1
            for c, q in rows.items():
                ws.cell(r, 1, T[c][0]); ws.cell(r, 2, q); ws.cell(r, 3, f"=Цены!C{cell[c]}"); ws.cell(r, 4, f"=B{r}*C{r}"); ws.cell(r, 5, T[c][3]); ws.cell(r, 6, T[c][4]); link(ws.cell(r, 7), T[c][5])
                for k in (3, 4): ws.cell(r, k).number_format = M
                r += 1
            ws.cell(h, 4, f"=SUM(D{h + 1}:D{r - 1})").number_format = M; subs.append(f"D{h}")
            for k in range(1, 8): ws.cell(h, k).font = B; ws.cell(h, k).fill = G
        t = r; ws.cell(t, 1, "Товары"); ws.cell(t, 4, "=" + "+".join(subs)); r += 1; w0 = r; ws.cell(r, 1, "Работы и доставка"); ws.cell(r, 2, "от"); ws.cell(r, 3, "до"); r += 1
        for n, a, b, hw, u in works(v): ws.cell(r, 1, n); ws.cell(r, 2, a); ws.cell(r, 3, b); ws.cell(r, 5, hw); link(ws.cell(r, 7), u); r += 1
        ws.cell(r, 1, "Вместе"); ws.cell(r, 2, f"=D{t}+SUM(B{w0 + 1}:B{r - 1})"); ws.cell(r, 3, f"=D{t}+SUM(C{w0 + 1}:C{r - 1})")
        for x in (t, w0, r):
            for k in range(1, 8): ws.cell(x, k).font = B; ws.cell(x, k).fill = G
        for x in range(t, r + 1):
            for k in (2, 3, 4): ws.cell(x, k).number_format = M
        for row in ws.iter_rows(min_row=4, max_row=r, max_col=7):
            for c in row: c.alignment = Alignment(wrap_text=True, vertical="top")
        page(ws, (56, 15, 15, 15, 24, 42, 11)); ws.freeze_panes = "A4"; res[v] = (t, w0, r)
    main["A1"] = "Переговорная: семь вариантов, цены brutto на 30.11.2026"; main["A1"].font = Font(bold=True, size=13)
    head(main, 3, ["Вариант", "Товары", "Работы и доставка от", "до", "Вместе от", "до", "Согласие арендодателя"])
    for k, v in enumerate(V, 4):
        n, (t, w0, e) = f"'{NAME[v]}'", res[v]
        for c, x in enumerate([NAME[v], f"={n}!D{t}", f"=SUM({n}!B{w0 + 1}:B{e - 1})", f"=SUM({n}!C{w0 + 1}:C{e - 1})", f"={n}!B{e}", f"={n}!C{e}", ("покраска стены" + (", место логотипа" if v == "v2" else "")) if v in PAINT else "не нужно"], 1): main.cell(k, c, x); main.cell(k, c).number_format = M
    r = 4 + len(V) + 1
    for title, xs in (("Не вошло", NOT_IN), ("Что важно знать", NOTES)):
        main.cell(r, 1, title).font = B; r += 1
        for x in xs: main.cell(r, 1, x); main.merge_cells(start_row=r, start_column=1, end_row=r, end_column=7); main.cell(r, 1).alignment = Alignment(wrap_text=True, vertical="top"); main.row_dimensions[r].height = 32; r += 1
        r += 1
    page(main, (24, 16, 18, 16, 16, 16, 34)); wb.save(path)


if __name__ == "__main__":
    assert all(x[2] > 0 and x[5].startswith("https://") for x in T.values()), "товар без цены или ссылки"
    open(os.path.join(D, "..", "smeta.md"), "w", encoding="utf-8").write(md()); xlsx(os.path.join(D, "..", "smeta.xlsx"))
    for v in V: print(NAME[v], *[zl(x) for x in itog(v)])
