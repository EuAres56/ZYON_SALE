/* Gerador Zyon: anúncios 1:1 para o Mercado Livre */
(function () {
    "use strict";
    const $ = (id) => document.getElementById(id);
    const W = 1200;
    const DISPLAY = '"Barlow Condensed","Arial Narrow",Impact,sans-serif';
    const BODY =
        'Inter,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif';
    const NAMES = [
        "capa",
        "frente-e-traseira",
        "ficha-da-peca",
        "mockup",
        "informativo",
    ];
    const TITLES = [
        "1 · Capa",
        "2 · Frente e traseira",
        "3 · Ficha da peça",
        "4 · Mockup na mão",
        "5 · Informativo",
    ];

    const state = {
        front: {
            img: null,
            url: null,
            l: 0,
            t: 0,
            r: 0,
            b: 0,
            rot: 0,
            rad: 0.06,
        },
        back: {
            img: null,
            url: null,
            l: 0,
            t: 0,
            r: 0,
            b: 0,
            rot: 0,
            rad: 0.06,
        },
        logo: null,
        cover: null, // imagem de capa de outra marca (opcional)
        hand: { a: null, b: null }, // a = mao_1 (atrás da tela), b = mao_2 (por cima)
    };
    const ASSETS = {
        logo: "assets/images/logo.png",
        mao1: "assets/images/mao_1.png",
        mao2: "assets/images/mao_2.png",
    };
    const HAND_PIVOT = { x: 150, y: 260 }; // ponto da mão (px da imagem) que fica sobre a borda da tela
    const HAND_BASE_H = 880; // altura da mão na arte final de 1200 px, com tamanho 100%
    let ver = 0;

    /* ---------- utilidades ---------- */
    const mk = (w, h) => {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        return c;
    };
    function hexToRgb(h) {
        h = h.replace("#", "");
        if (h.length === 3)
            h = h
                .split("")
                .map((c) => c + c)
                .join("");
        const n = parseInt(h, 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    function rgba(h, a) {
        const [r, g, b] = hexToRgb(h);
        return `rgba(${r},${g},${b},${a})`;
    }
    function mix(a, b, t) {
        const A = hexToRgb(a),
            B = hexToRgb(b);
        return (
            "#" +
            A.map((v, i) =>
                Math.round(v + (B[i] - v) * t)
                    .toString(16)
                    .padStart(2, "0"),
            ).join("")
        );
    }
    function lum(h) {
        const [r, g, b] = hexToRgb(h).map((v) => {
            v /= 255;
            return v <= 0.03928
                ? v / 12.92
                : Math.pow((v + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
    function onColor(h) {
        return lum(h) > 0.42 ? "#111214" : "#ffffff";
    }
    function rr(ctx, x, y, w, h, r) {
        r = Math.max(0, Math.min(r, w / 2, h / 2));
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }
    function setLS(ctx, v) {
        if ("letterSpacing" in ctx) ctx.letterSpacing = v;
    }
    function fitFont(ctx, text, weight, maxSize, minSize, maxW, fam) {
        let s = maxSize;
        for (;;) {
            ctx.font = `${weight} ${s}px ${fam}`;
            if (ctx.measureText(text).width <= maxW || s <= minSize) break;
            s -= 2;
        }
        return s;
    }
    function wrap(ctx, text, maxW) {
        const out = [];
        String(text)
            .split("\n")
            .forEach((par) => {
                const words = par.split(/\s+/).filter(Boolean);
                let line = "";
                words.forEach((w) => {
                    const t = line ? line + " " + w : w;
                    if (ctx.measureText(t).width > maxW && line) {
                        out.push(line);
                        line = w;
                    } else line = t;
                });
                out.push(line);
            });
        return out;
    }
    function slug(s) {
        return (
            (s || "tela")
                .normalize("NFD")
                .replace(/[̀-ͯ]/g, "")
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-+|-+$/g, "") || "tela"
        );
    }
    function qualTag(q) {
        return /orig/i.test(q)
            ? "ORG"
            : q.replace(/\s+/g, "").slice(0, 4).toUpperCase();
    }
    function sub(t, d) {
        return t
            .replace(/\{modelo\}/gi, d.modelo)
            .replace(/\{garantia\}/gi, d.garantia || "90 dias");
    }
    function rng(seed) {
        return function () {
            seed |= 0;
            seed = (seed + 0x6d2b79f5) | 0;
            let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    /* ---------- peças (recorte das fotos) ---------- */
    function makePiece(side) {
        const s = state[side],
            img = s.img;
        const iw = img.naturalWidth,
            ih = img.naturalHeight;
        const x0 = s.l * iw,
            y0 = s.t * ih,
            x1 = iw - s.r * iw,
            y1 = ih - s.b * ih;
        const w = Math.max(8, x1 - x0),
            h = Math.max(8, y1 - y0);
        const k = Math.min(1, 1800 / Math.max(w, h));
        const c = mk(Math.round(w * k), Math.round(h * k)),
            g = c.getContext("2d");
        g.imageSmoothingQuality = "high";
        const r = s.rad * Math.min(c.width, c.height);
        rr(g, 0, 0, c.width, c.height, r);
        g.clip();
        g.translate(c.width / 2, c.height / 2);
        g.rotate((s.rot * Math.PI) / 180);
        g.scale(k, k);
        g.drawImage(img, -(x0 + w / 2), -(y0 + h / 2));
        c._r = r;
        return c;
    }
    function demoPiece(side) {
        const w = 540,
            h = 1100,
            c = mk(w, h),
            g = c.getContext("2d");
        if (side === "front") {
            rr(g, 0, 0, w, h, 46);
            g.fillStyle = "#07080a";
            g.fill();
            rr(g, 14, 14, w - 28, h - 28, 34);
            const gr = g.createLinearGradient(0, 0, w, h);
            gr.addColorStop(0, "#172a52");
            gr.addColorStop(0.55, "#6a2b66");
            gr.addColorStop(1, "#ff7a2e");
            g.fillStyle = gr;
            g.fill();
            g.fillStyle = "#fff";
            g.font = `700 150px ${BODY}`;
            g.textAlign = "center";
            g.textBaseline = "alphabetic";
            g.fillText("12:30", w / 2, 330);
            g.font = `500 28px ${BODY}`;
            g.fillStyle = "rgba(255,255,255,.8)";
            g.fillText("sexta, 6 de dezembro", w / 2, 382);
            g.beginPath();
            g.arc(w / 2, 52, 15, 0, 7);
            g.fillStyle = "#050506";
            g.fill();
            for (let i = 0; i < 8; i++) {
                const x = 60 + (i % 4) * 112,
                    y = 640 + Math.floor(i / 4) * 130;
                rr(g, x, y, 84, 84, 22);
                g.fillStyle = "rgba(255,255,255,.16)";
                g.fill();
            }
            g.save();
            rr(g, 14, 14, w - 28, h - 28, 34);
            g.clip();
            g.fillStyle = "rgba(255,255,255,.07)";
            g.beginPath();
            g.moveTo(w * 0.35, 0);
            g.lineTo(w, 0);
            g.lineTo(w, h * 0.45);
            g.closePath();
            g.fill();
            g.restore();
            g.fillStyle = "rgba(255,255,255,.55)";
            g.font = `600 20px ${BODY}`;
            g.fillText("EXEMPLO", w / 2, 1040);
        } else {
            rr(g, 0, 0, w, h, 30);
            const gr = g.createLinearGradient(0, 0, w, h);
            gr.addColorStop(0, "#d3d6da");
            gr.addColorStop(1, "#a3a8ae");
            g.fillStyle = gr;
            g.fill();
            g.fillStyle = "#b3262c";
            rr(g, w / 2 - 70, 46, 56, 56, 28);
            g.fill();
            g.fillStyle = "#fff";
            g.beginPath();
            g.arc(w / 2 - 42, 74, 10, 0, 7);
            g.fill();
            g.fillStyle = "#1c46c8";
            rr(g, w / 2 - 8, 46, 76, 56, 10);
            g.fill();
            g.fillStyle = "#1b1c1f";
            g.font = `600 13px ${BODY}`;
            g.textAlign = "left";
            g.fillText("PM6725JB2-3", 120, 250);
            g.fillText("H644P4107RA6210LB30MD", 120, 268);
            g.fillStyle = "#f0a431";
            g.beginPath();
            g.moveTo(236, 470);
            g.lineTo(292, 470);
            g.lineTo(292, 760);
            g.lineTo(250, 830);
            g.lineTo(250, 930);
            g.lineTo(190, 930);
            g.lineTo(190, 810);
            g.lineTo(236, 740);
            g.closePath();
            g.fill();
            g.fillStyle = "#17181a";
            g.fillRect(30, 880, 150, 200);
            g.fillRect(230, 950, 280, 130);
            g.fillRect(200, 1040, 310, 40);
            g.fillStyle = "#e6d86a";
            g.fillRect(260, 980, 160, 44);
            g.fillStyle = "#1b1c1f";
            g.font = `700 20px ${BODY}`;
            g.textAlign = "center";
            g.fillText("EXEMPLO", w / 2, 420);
        }
        c._r = side === "front" ? 46 : 30;
        return c;
    }
    let pc = { key: -1, val: null, tray: null };
    function pieces() {
        if (pc.key === ver && pc.val) return pc.val;
        pc = {
            key: ver,
            val: {
                front: state.front.img
                    ? makePiece("front")
                    : demoPiece("front"),
                back: state.back.img ? makePiece("back") : demoPiece("back"),
            },
            tray: null,
        };
        return pc.val;
    }
    function drawPiece(ctx, p, cx, cy, maxW, maxH, deg, sh) {
        sh = sh || {};
        const k = Math.min(maxW / p.width, maxH / p.height),
            w = p.width * k,
            h = p.height * k;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(((deg || 0) * Math.PI) / 180);
        if (sh.color) {
            ctx.shadowColor = sh.color;
            ctx.shadowBlur = sh.blur || 40;
            ctx.shadowOffsetX = sh.x || 0;
            ctx.shadowOffsetY = sh.y === undefined ? 20 : sh.y;
        }
        ctx.drawImage(p, -w / 2, -h / 2, w, h);
        ctx.shadowColor = "transparent";
        if (sh.edge !== false) {
            rr(ctx, -w / 2, -h / 2, w, h, (p._r || 0) * k);
            ctx.strokeStyle = "rgba(255,255,255,.16)";
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        ctx.restore();
        return { x: cx - w / 2, y: cy - h / 2, w: w, h: h };
    }

    /* ---------- logo / marca d'água ---------- */
    let defLogoC = null;
    function defLogo() {
        if (defLogoC) return defLogoC;
        const c = mk(300, 100),
            g = c.getContext("2d");
        rr(g, 3, 3, 294, 94, 22);
        g.fillStyle = "#14161a";
        g.fill();
        g.strokeStyle = "rgba(255,255,255,.7)";
        g.lineWidth = 3;
        g.stroke();
        g.fillStyle = "#ff6a1a";
        g.beginPath();
        g.arc(50, 50, 15, 0, 7);
        g.fill();
        g.fillStyle = "#fff";
        g.textBaseline = "middle";
        g.textAlign = "left";
        if ("letterSpacing" in g) g.letterSpacing = "3px";
        let fz = 40;
        for (; fz > 18; fz -= 2) {
            g.font = `800 ${fz}px ${DISPLAY}`;
            if (g.measureText("SUA LOGO").width <= 190) break;
        }
        g.fillText("SUA LOGO", 80, 53);
        return (defLogoC = c);
    }
    function watermark(ctx, corner) {
        const lg = state.logo || defLogo();
        const ar =
            (lg.naturalWidth || lg.width) / (lg.naturalHeight || lg.height);
        let h = 58,
            w = h * ar;
        if (w > 230) {
            w = 230;
            h = w / ar;
        }
        const m = 40,
            x = corner === "bl" ? m : W - m - w,
            y = W - m - h;
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.drawImage(lg, x, y, w, h);
        ctx.restore();
    }

    /* ---------- dados do formulário ---------- */
    function getData() {
        const v = (id) => $(id).value.trim();
        return {
            modelo: (v("modelo") || "MODELO").toUpperCase(),
            marca: v("marca"),
            qual: v("qual") || "Original",
            codigo: v("codigo"),
            cond: $("cond").value,
            moldura: $("moldura").value,
            garantia: v("garantia"),
            danos: [...document.querySelectorAll(".dano:checked")].map(
                (i) => i.value,
            ),
            outros: v("outros"),
            loja: v("loja"),
            accent: $("accent").value,
            dark: $("dark").value,
            destaques: v("destaques")
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean)
                .slice(0, 4),
            t_compat: v("t_compat"),
            t_conteudo: v("t_conteudo"),
            t_garantia: v("t_garantia"),
            t_instal: v("t_instal"),
            t_obs: v("t_obs"),
            size: +$("size").value,
            support: $("support").value,
            mist: $("mist").value,
            cover: { s: +$("cover_s").value, rot: +$("cover_r").value },
            hand: {
                s: +$("hand_s").value,
                rot: +$("hand_r").value,
                dx: +$("hand_x").value,
                dy: +$("hand_y").value,
            },
        };
    }

    /* ---------- cena 1: capa ---------- */
    function layoutTitle(ctx, text, maxW, maxSize, minSize) {
        const one = fitFont(ctx, text, 800, maxSize, minSize, maxW, DISPLAY);
        let best = { lines: [text], size: one };
        if (text.includes(" ")) {
            const words = text.split(" ");
            let bs = 0,
                bl = null;
            for (let i = 1; i < words.length; i++) {
                const a = words.slice(0, i).join(" "),
                    b = words.slice(i).join(" ");
                const s = Math.min(
                    fitFont(ctx, a, 800, maxSize, minSize, maxW, DISPLAY),
                    fitFont(ctx, b, 800, maxSize, minSize, maxW, DISPLAY),
                );
                if (s > bs) {
                    bs = s;
                    bl = [a, b];
                }
            }
            if (bl && bs > one * 1.15) best = { lines: bl, size: bs };
        }
        return best;
    }
    function scene1(ctx, d, P) {
        const A = d.accent,
            D = d.dark,
            onA = onColor(A);
        ctx.fillStyle = D;
        ctx.fillRect(0, 0, W, W);
        let g = ctx.createRadialGradient(200, 200, 0, 200, 200, 900);
        g.addColorStop(0, rgba(d.support, 1));
        g.addColorStop(1, rgba(d.support, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, W);
        g = ctx.createLinearGradient(700, 0, 1200, 1200);
        g.addColorStop(0, A);
        g.addColorStop(1, mix(A, "#000000", 0.18));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(700, 0);
        ctx.lineTo(W, 0);
        ctx.lineTo(W, W);
        ctx.lineTo(430, W);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = rgba("#ffffff", 0.16);
        ctx.lineWidth = 3;
        [-36, -72].forEach((o) => {
            ctx.beginPath();
            ctx.moveTo(700 + o, 0);
            ctx.lineTo(430 + o, W);
            ctx.stroke();
        });
        g = ctx.createRadialGradient(860, 600, 40, 860, 600, 570);
        g.addColorStop(0, rgba("#ffffff", 0.3));
        g.addColorStop(1, rgba("#ffffff", 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, W);
        if (state.cover) {
            const cs = d.cover.s / 100;
            drawPiece(
                ctx,
                state.cover,
                860,
                600,
                600 * cs,
                1000 * cs,
                d.cover.rot,
                {
                    color: "rgba(0,0,0,.55)",
                    blur: 60,
                    x: -24,
                    y: 42,
                    edge: false,
                },
            );
        } else
            drawPiece(ctx, P.front, 860, 600, 520, 990, -6, {
                color: "rgba(0,0,0,.55)",
                blur: 60,
                x: -24,
                y: 42,
            });

        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        if (d.loja) {
            ctx.fillStyle = A;
            ctx.fillRect(70, 72, 8, 40);
            ctx.fillStyle = "#ffffff";
            ctx.font = `700 30px ${BODY}`;
            setLS(ctx, "4px");
            ctx.fillText(d.loja.toUpperCase().slice(0, 26), 94, 102);
            setLS(ctx, "0px");
        }
        let y = 300;
        ctx.fillStyle = A;
        ctx.font = `700 36px ${DISPLAY}`;
        setLS(ctx, "7px");
        ctx.fillText(
            d.marca ? "TELA " + d.marca.toUpperCase() : "TELA COMPLETA",
            70,
            y,
        );
        setLS(ctx, "0px");
        y += 26;
        const t = layoutTitle(ctx, d.modelo, 540, 240, 90);
        ctx.font = `800 ${t.size}px ${DISPLAY}`;
        ctx.fillStyle = "#ffffff";
        t.lines.forEach((ln, i) => {
            ctx.fillText(ln, 66, y + t.size * 0.82 + i * t.size * 0.9);
        });
        y += t.size * 0.82 + (t.lines.length - 1) * t.size * 0.9 + 36;
        ctx.font = `700 30px ${DISPLAY}`;
        setLS(ctx, "3px");
        let pw = ctx.measureText(d.qual.toUpperCase()).width + 52;
        rr(ctx, 70, y, pw, 56, 10);
        ctx.fillStyle = A;
        ctx.fill();
        ctx.fillStyle = onA;
        ctx.textBaseline = "middle";
        ctx.fillText(d.qual.toUpperCase(), 96, y + 29);
        const cond = d.cond.split(",")[0].toUpperCase();
        const cw = ctx.measureText(cond).width + 52;
        rr(ctx, 70 + pw + 14, y, cw, 56, 10);
        ctx.strokeStyle = rgba("#ffffff", 0.6);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.fillText(cond, 70 + pw + 14 + 26, y + 29);
        setLS(ctx, "0px");
        y += 56 + 54;
        ctx.font = `600 31px ${BODY}`;
        d.destaques.forEach((txt) => {
            ctx.beginPath();
            ctx.arc(88, y, 18, 0, Math.PI * 2);
            ctx.fillStyle = A;
            ctx.fill();
            ctx.strokeStyle = onA;
            ctx.lineWidth = 4;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.beginPath();
            ctx.moveTo(79, y + 1);
            ctx.lineTo(86, y + 8);
            ctx.lineTo(98, y - 7);
            ctx.stroke();
            ctx.fillStyle = "#ffffff";
            ctx.textBaseline = "middle";
            ctx.fillText(txt, 122, y + 2);
            y += 58;
        });
        ctx.textBaseline = "alphabetic";
        watermark(ctx, "br");
    }

    /* ---------- cena 2: frente e traseira ---------- */
    function scene2(ctx, d, P) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, W, W);
        let g = ctx.createRadialGradient(600, 560, 100, 600, 560, 760);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(1, "#eceef1");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, W);
        const sh = {
            color: "rgba(20,24,30,.30)",
            blur: 46,
            x: 0,
            y: 26,
            edge: false,
        };
        drawPiece(ctx, P.front, 320, 540, 470, 880, 0, sh);
        drawPiece(ctx, P.back, 880, 540, 470, 880, 0, sh);
        ctx.textAlign = "center";
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = "#2b3038";
        ctx.font = `700 34px ${DISPLAY}`;
        setLS(ctx, "8px");
        ctx.fillText("FRENTE", 320, 1034);
        ctx.fillText("TRASEIRA", 880, 1034);
        setLS(ctx, "0px");
        ctx.fillStyle = d.accent;
        ctx.fillRect(320 - 26, 1052, 52, 5);
        ctx.fillRect(880 - 26, 1052, 52, 5);
        watermark(ctx, "br");
    }

    /* ---------- cena 3: ficha ---------- */
    function scene3(ctx, d, P) {
        let g = ctx.createLinearGradient(0, 0, 0, W);
        g.addColorStop(0, mix(d.mist, "#ffffff", 0.55));
        g.addColorStop(1, mix(d.mist, "#000000", 0.05));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, W);
        drawPiece(ctx, P.back, 340, 560, 450, 900, 0, {
            color: "rgba(20,24,30,.32)",
            blur: 50,
            x: 0,
            y: 28,
            edge: false,
        });
        ctx.save();
        ctx.shadowColor = "rgba(20,24,30,.16)";
        ctx.shadowBlur = 40;
        ctx.shadowOffsetY = 14;
        rr(ctx, 620, 60, 520, 1000, 26);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.restore();
        const x = 664,
            iw = 432;
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = d.accent;
        ctx.fillRect(x, 118, 8, 30);
        ctx.fillStyle = "#6b7280";
        ctx.font = `700 22px ${BODY}`;
        setLS(ctx, "4px");
        ctx.fillText("FICHA DA PEÇA", x + 22, 142);
        setLS(ctx, "0px");
        const ts = fitFont(ctx, d.modelo, 800, 96, 44, iw, DISPLAY);
        ctx.fillStyle = "#14171c";
        ctx.font = `800 ${ts}px ${DISPLAY}`;
        ctx.fillText(d.modelo, x, 142 + 16 + ts * 0.82);
        let y = 142 + 16 + ts * 0.82 + 26;
        ctx.fillStyle = "#e3e6ea";
        ctx.fillRect(x, y, iw, 2);
        y += 22;
        const rows = [
            ["Qualidade", d.qual],
            ["Condição", d.cond],
        ];
        if (d.moldura !== "Não aplicável") rows.push(["Aro", d.moldura]);
        if (d.codigo) rows.push(["Código", d.codigo]);
        if (d.garantia) rows.push(["Garantia", d.garantia]);
        const pitch = d.danos.length > 4 ? 78 : d.danos.length > 2 ? 88 : 100;
        rows.forEach((r) => {
            ctx.fillStyle = "#6b7280";
            ctx.font = `600 20px ${BODY}`;
            setLS(ctx, "2px");
            ctx.fillText(r[0].toUpperCase(), x, y + 18);
            setLS(ctx, "0px");
            ctx.fillStyle = "#14171c";
            const fs = fitFont(ctx, r[1], 700, 36, 20, iw, BODY);
            ctx.font = `700 ${fs}px ${BODY}`;
            ctx.fillText(r[1], x, y + 58);
            y += pitch;
        });
        ctx.fillStyle = "#e3e6ea";
        ctx.fillRect(x, y - 6, iw, 2);
        y += 22;
        ctx.fillStyle = "#6b7280";
        ctx.font = `600 19px ${BODY}`;
        setLS(ctx, "2px");
        ctx.fillText("DANOS E OBSERVAÇÕES", x, y + 16);
        setLS(ctx, "0px");
        y += 36;
        ctx.font = `600 23px ${BODY}`;
        const chips = d.danos.length ? d.danos : ["Nenhum dano aparente"];
        const ok = !d.danos.length;
        let cx = x,
            cy = y;
        chips.forEach((txt) => {
            const w = ctx.measureText(txt).width + 38;
            if (cx + w > x + iw) {
                cx = x;
                cy += 54;
            }
            rr(ctx, cx, cy, w, 42, 21);
            ctx.fillStyle = ok ? "#e7f6ec" : "#fdecea";
            ctx.fill();
            ctx.strokeStyle = ok ? "#abdcbc" : "#f3b9b2";
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = ok ? "#067647" : "#b42318";
            ctx.textBaseline = "middle";
            ctx.fillText(txt, cx + 19, cy + 22);
            ctx.textBaseline = "alphabetic";
            cx += w + 10;
        });
        y = cy + 42 + 26;
        if (d.outros) {
            ctx.fillStyle = "#4b5563";
            ctx.font = `500 24px ${BODY}`;
            const lines = wrap(ctx, d.outros, iw),
                maxL = Math.max(0, Math.floor((1020 - y) / 32));
            lines.slice(0, maxL).forEach((ln, i) => {
                let t = ln;
                if (i === maxL - 1 && lines.length > maxL)
                    t = ln.replace(/\s*\S*$/, "") + "…";
                ctx.fillText(t, x, y + 22 + i * 32);
            });
        }
        watermark(ctx, "bl");
    }

    /* ---------- cena 4: mockup ---------- */
    function buildTray(back) {
        const c = mk(W, W),
            g = c.getContext("2d"),
            R = rng(7);
        g.fillStyle = "#15161a";
        g.fillRect(0, 0, W, W);
        g.save();
        g.translate(600, 600);
        g.rotate((-30 * Math.PI) / 180);
        const cw = 330,
            ch = 650,
            gap = 46;
        for (let iy = -5; iy <= 5; iy++)
            for (let ix = -5; ix <= 5; ix++) {
                const x = ix * (cw + gap),
                    y = iy * (ch + gap) + (ix % 2 ? ch * 0.18 : 0);
                rr(g, x - cw / 2 - 16, y - ch / 2 - 16, cw + 32, ch + 32, 26);
                const gr = g.createLinearGradient(
                    x - cw / 2,
                    y - ch / 2,
                    x + cw / 2,
                    y + ch / 2,
                );
                gr.addColorStop(0, "#5a5e66");
                gr.addColorStop(0.5, "#2d3035");
                gr.addColorStop(1, "#4b4f56");
                g.fillStyle = gr;
                g.fill();
                rr(g, x - cw / 2 - 4, y - ch / 2 - 4, cw + 8, ch + 8, 20);
                g.fillStyle = "#0d0e10";
                g.fill();
                drawPiece(g, back, x, y, cw, ch, 0, {
                    color: "rgba(0,0,0,.5)",
                    blur: 18,
                    y: 8,
                    edge: false,
                });
                g.fillStyle = "rgba(0,0,0," + (R() * 0.35).toFixed(2) + ")";
                rr(g, x - cw / 2, y - ch / 2, cw, ch, 10);
                g.fill();
            }
        g.restore();
        return c;
    }
    function blurred(src, px) {
        const c = mk(src.width, src.height),
            g = c.getContext("2d");
        if ("filter" in g) {
            g.filter = "blur(" + px + "px)";
            g.drawImage(src, 0, 0);
            g.filter = "none";
        } else {
            const f = Math.max(2, Math.round(px));
            let cur = src;
            for (let i = 0; i < 2; i++) {
                const sm = mk(
                    Math.ceil(cur.width / f),
                    Math.ceil(cur.height / f),
                );
                sm.getContext("2d").drawImage(cur, 0, 0, sm.width, sm.height);
                cur = sm;
            }
            g.imageSmoothingEnabled = true;
            g.drawImage(cur, 0, 0, c.width, c.height);
        }
        return c;
    }
    function fitRect(p, cx, cy, maxW, maxH) {
        const k = Math.min(maxW / p.width, maxH / p.height),
            w = p.width * k,
            h = p.height * k;
        return { x: cx - w / 2, y: cy - h / 2, w: w, h: h };
    }
    function rotPt(cx, cy, x, y, deg) {
        const a = (deg * Math.PI) / 180,
            dx = x - cx,
            dy = y - cy;
        return {
            x: cx + dx * Math.cos(a) - dy * Math.sin(a),
            y: cy + dx * Math.sin(a) + dy * Math.cos(a),
        };
    }
    // mao_1 e mao_2 têm a mesma origem (canto superior esquerdo) e a mesma escala.
    function drawHandLayer(ctx, img, anchor, c, under) {
        if (!img || !state.hand.a) return;
        const s = (HAND_BASE_H / state.hand.a.naturalHeight) * (c.s / 100);
        ctx.save();
        ctx.translate(anchor.x + c.dx, anchor.y + c.dy);
        ctx.rotate((c.rot * Math.PI) / 180);
        ctx.scale(s, s);
        ctx.shadowColor = "rgba(0,0,0,.55)";
        ctx.shadowBlur = under ? 44 : 30;
        ctx.shadowOffsetX = under ? -10 : -8;
        ctx.shadowOffsetY = under ? 16 : 12;
        ctx.drawImage(img, -HAND_PIVOT.x, -HAND_PIVOT.y);
        ctx.restore();
    }
    function scene4(ctx, d, P) {
        if (!pc.tray) pc.tray = blurred(buildTray(P.back), 7);
        ctx.drawImage(pc.tray, 0, 0, W, W);
        ctx.fillStyle = "rgba(0,0,0,.28)";
        ctx.fillRect(0, 0, W, W);
        let g = ctx.createRadialGradient(560, 600, 200, 600, 600, 860);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(1, "rgba(0,0,0,.72)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, W);
        g = ctx.createRadialGradient(560, 560, 20, 560, 560, 520);
        g.addColorStop(0, "rgba(255,255,255,.20)");
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, W);
        const cx = 540,
            cy = 590,
            deg = 2;
        const r = fitRect(P.back, cx, cy, 540, 960);
        const anchor = rotPt(cx, cy, r.x + r.w, r.y + r.h * 0.58, deg); // ponto na borda direita da tela
        // 1) sombra da tela no fundo  2) mão por trás  3) tela (sem sombra)  4) pontas dos dedos, só sobre a tela
        drawPiece(ctx, P.back, cx, cy, 540, 960, deg, {
            color: "rgba(0,0,0,.65)",
            blur: 70,
            x: -10,
            y: 40,
            edge: false,
        });
        drawHandLayer(ctx, state.hand.a, anchor, d.hand, true);
        drawPiece(ctx, P.back, cx, cy, 540, 960, deg, {});
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((deg * Math.PI) / 180);
        rr(
            ctx,
            -r.w / 2 - 4,
            -r.h / 2 - 4,
            r.w + 8,
            r.h + 8,
            (P.back._r || 0) * (r.w / P.back.width) + 4,
        );
        ctx.clip(); // formato da tela + 4 px de folga (cobre o brilho da borda)
        ctx.rotate((-deg * Math.PI) / 180);
        ctx.translate(-cx, -cy);
        drawHandLayer(ctx, state.hand.b, anchor, d.hand, false);
        ctx.restore();
        ctx.textAlign = "right";
        ctx.textBaseline = "alphabetic";
        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,.7)";
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 6;
        const fs = fitFont(ctx, d.modelo, 800, 150, 60, 310, DISPLAY);
        ctx.fillStyle = "#ffffff";
        ctx.font = `800 ${fs}px ${DISPLAY}`;
        ctx.fillText(d.modelo, 1150, 340);
        ctx.restore();
        const tag = qualTag(d.qual);
        ctx.font = `700 40px ${DISPLAY}`;
        setLS(ctx, "4px");
        const tw = ctx.measureText(tag).width + 56;
        rr(ctx, W - 40 - tw, W - 40 - 64, tw, 64, 12);
        ctx.fillStyle = d.accent;
        ctx.fill();
        ctx.fillStyle = onColor(d.accent);
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(tag, W - 40 - tw + 28, W - 40 - 30);
        setLS(ctx, "0px");
        ctx.textBaseline = "alphabetic";
        watermark(ctx, "bl");
    }

    /* ---------- cena 5: informativo ---------- */
    function icon(ctx, kind, cx, cy, col) {
        ctx.save();
        ctx.strokeStyle = col;
        ctx.lineWidth = 3.5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        if (kind === "phone") {
            rr(ctx, cx - 13, cy - 22, 26, 44, 6);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx - 4, cy + 15);
            ctx.lineTo(cx + 4, cy + 15);
            ctx.stroke();
        }
        if (kind === "box") {
            ctx.beginPath();
            ctx.moveTo(cx, cy - 22);
            ctx.lineTo(cx + 22, cy - 11);
            ctx.lineTo(cx + 22, cy + 12);
            ctx.lineTo(cx, cy + 23);
            ctx.lineTo(cx - 22, cy + 12);
            ctx.lineTo(cx - 22, cy - 11);
            ctx.closePath();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx - 22, cy - 11);
            ctx.lineTo(cx, cy);
            ctx.lineTo(cx + 22, cy - 11);
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx, cy + 23);
            ctx.stroke();
        }
        if (kind === "shield") {
            ctx.beginPath();
            ctx.moveTo(cx, cy - 23);
            ctx.lineTo(cx + 19, cy - 15);
            ctx.lineTo(cx + 19, cy + 2);
            ctx.quadraticCurveTo(cx + 17, cy + 17, cx, cy + 24);
            ctx.quadraticCurveTo(cx - 17, cy + 17, cx - 19, cy + 2);
            ctx.lineTo(cx - 19, cy - 15);
            ctx.closePath();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx - 8, cy);
            ctx.lineTo(cx - 2, cy + 7);
            ctx.lineTo(cx + 9, cy - 7);
            ctx.stroke();
        }
        if (kind === "tool") {
            ctx.beginPath();
            ctx.moveTo(cx - 18, cy + 18);
            ctx.lineTo(cx + 6, cy - 6);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(cx + 12, cy - 12, 10, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();
    }
    function scene5(ctx, d, P) {
        const A = d.accent,
            D = d.dark,
            onA = onColor(A);
        ctx.fillStyle = D;
        ctx.fillRect(0, 0, W, W);
        let g = ctx.createRadialGradient(1100, 80, 0, 1100, 80, 900);
        g.addColorStop(0, rgba(d.support, 1));
        g.addColorStop(1, rgba(d.support, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, W);
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = A;
        ctx.fillRect(70, 84, 8, 34);
        ctx.fillStyle = "#ffffff";
        ctx.font = `700 26px ${BODY}`;
        setLS(ctx, "5px");
        ctx.fillText("INFORMAÇÕES DO PRODUTO", 94, 111);
        setLS(ctx, "0px");
        const ts = fitFont(ctx, d.modelo, 800, 150, 60, 1000, DISPLAY);
        ctx.font = `800 ${ts}px ${DISPLAY}`;
        ctx.fillStyle = "#ffffff";
        ctx.fillText(d.modelo, 66, 150 + ts * 0.8);
        ctx.fillStyle = rgba("#ffffff", 0.65);
        ctx.font = `600 28px ${BODY}`;
        ctx.fillText(
            (d.marca ? d.marca + " · " : "") + "Tela " + d.qual.toLowerCase(),
            70,
            150 + ts * 0.8 + 46,
        );
        const cards = [
            ["phone", "COMPATIBILIDADE", sub(d.t_compat, d)],
            ["box", "CONTEÚDO", sub(d.t_conteudo, d)],
            ["shield", "GARANTIA", sub(d.t_garantia, d)],
            ["tool", "INSTALAÇÃO", sub(d.t_instal, d)],
        ];
        const cx0 = 70,
            cy0 = 340,
            cw = 505,
            chh = 240,
            gap = 26;
        cards.forEach((c, i) => {
            const x = cx0 + (i % 2) * (cw + gap),
                y = cy0 + Math.floor(i / 2) * (chh + gap);
            rr(ctx, x, y, cw, chh, 18);
            ctx.fillStyle = rgba("#ffffff", 0.06);
            ctx.fill();
            ctx.strokeStyle = rgba("#ffffff", 0.13);
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(x + 52, y + 52, 32, 0, Math.PI * 2);
            ctx.fillStyle = A;
            ctx.fill();
            icon(ctx, c[0], x + 52, y + 52, onA);
            ctx.fillStyle = "#ffffff";
            ctx.font = `700 22px ${BODY}`;
            setLS(ctx, "3px");
            ctx.fillText(c[1], x + 100, y + 60);
            setLS(ctx, "0px");
            ctx.fillStyle = rgba("#ffffff", 0.82);
            ctx.font = `500 25px ${BODY}`;
            wrap(ctx, c[2], cw - 56)
                .slice(0, 4)
                .forEach((ln, j) => ctx.fillText(ln, x + 28, y + 116 + j * 33));
        });
        const oy = cy0 + 2 * (chh + gap) + 6,
            oh = 1070 - oy;
        rr(ctx, cx0, oy, cw * 2 + gap, oh, 18);
        ctx.fillStyle = rgba(A, 0.1);
        ctx.fill();
        ctx.strokeStyle = rgba(A, 0.7);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = A;
        ctx.font = `700 22px ${BODY}`;
        setLS(ctx, "3px");
        ctx.fillText("OBSERVAÇÕES", cx0 + 28, oy + 46);
        setLS(ctx, "0px");
        ctx.fillStyle = "#ffffff";
        ctx.font = `500 25px ${BODY}`;
        const maxL = Math.max(1, Math.floor((oh - 84) / 33));
        const lines = wrap(ctx, sub(d.t_obs, d), cw * 2 + gap - 56);
        lines.slice(0, maxL).forEach((ln, i) => {
            let t = ln;
            if (i === maxL - 1 && lines.length > maxL)
                t = ln.replace(/\s*\S*$/, "") + "…";
            ctx.fillText(t, cx0 + 28, oy + 90 + i * 33);
        });
        if (d.loja) {
            ctx.fillStyle = rgba("#ffffff", 0.7);
            ctx.font = `600 24px ${BODY}`;
            setLS(ctx, "3px");
            ctx.fillText(d.loja.toUpperCase().slice(0, 26), 70, W - 60);
            setLS(ctx, "0px");
        }
        watermark(ctx, "br");
    }

    /* ---------- renderização ---------- */
    const SCENES = [scene1, scene2, scene3, scene4, scene5];
    const canvases = [];
    function buildPreviews() {
        const box = $("previews");
        TITLES.forEach((t, i) => {
            const f = document.createElement("figure");
            const c = document.createElement("canvas");
            c.width = c.height = 1200;
            canvases.push(c);
            const cap = document.createElement("figcaption");
            cap.innerHTML = "<div>" + t + " <span>1:1</span></div>";
            const b = document.createElement("button");
            b.className = "sm";
            b.textContent = "Baixar";
            b.addEventListener("click", () => downloadOne(i));
            cap.appendChild(b);
            f.appendChild(c);
            f.appendChild(cap);
            box.appendChild(f);
        });
    }
    let pending = false;
    function schedule() {
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => {
            pending = false;
            renderAll();
        });
    }
    function renderAll() {
        const d = getData(),
            S = d.size / W,
            P = pieces();
        $("demoNote").hidden = !!(state.front.img && state.back.img);
        SCENES.forEach((fn, i) => {
            const c = canvases[i];
            if (c.width !== d.size) {
                c.width = d.size;
                c.height = d.size;
            }
            const ctx = c.getContext("2d");
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, c.width, c.height);
            ctx.setTransform(S, 0, 0, S, 0, 0);
            ctx.imageSmoothingQuality = "high";
            try {
                fn(ctx, d, P);
            } catch (e) {
                console.error("cena " + (i + 1), e);
            }
        });
    }

    /* ---------- download ---------- */
    function blobOf(c) {
        const png = $("fmt").value === "png";
        return new Promise((r) =>
            c.toBlob(r, png ? "image/png" : "image/jpeg", 0.93),
        );
    }
    function fileName(i) {
        const d = getData();
        return (
            slug(d.modelo) +
            "-" +
            (i + 1) +
            "-" +
            NAMES[i] +
            "." +
            ($("fmt").value === "png" ? "png" : "jpg")
        );
    }
    async function downloadOne(i) {
        try {
            const b = await blobOf(canvases[i]);
            const a = document.createElement("a");
            a.href = URL.createObjectURL(b);
            a.download = fileName(i);
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        } catch (e) {
            showTaint();
        }
    }
    const CRC = (() => {
        const t = new Uint32Array(256);
        for (let n = 0; n < 256; n++) {
            let c = n;
            for (let k = 0; k < 8; k++)
                c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
            t[n] = c >>> 0;
        }
        return t;
    })();
    function crc32(buf) {
        let c = 0xffffffff;
        for (let i = 0; i < buf.length; i++)
            c = CRC[(c ^ buf[i]) & 255] ^ (c >>> 8);
        return (c ^ 0xffffffff) >>> 0;
    }
    function makeZip(files) {
        const enc = new TextEncoder(),
            parts = [],
            central = [];
        let off = 0;
        const n = new Date(),
            dt =
                (((n.getFullYear() - 1980) << 9) |
                    ((n.getMonth() + 1) << 5) |
                    n.getDate()) &
                0xffff,
            tm =
                ((n.getHours() << 11) |
                    (n.getMinutes() << 5) |
                    (n.getSeconds() >> 1)) &
                0xffff;
        files.forEach((f) => {
            const nb = enc.encode(f.name),
                crc = crc32(f.data),
                sz = f.data.length;
            const lh = new DataView(new ArrayBuffer(30));
            lh.setUint32(0, 0x04034b50, true);
            lh.setUint16(4, 20, true);
            lh.setUint16(6, 0x0800, true);
            lh.setUint16(8, 0, true);
            lh.setUint16(10, tm, true);
            lh.setUint16(12, dt, true);
            lh.setUint32(14, crc, true);
            lh.setUint32(18, sz, true);
            lh.setUint32(22, sz, true);
            lh.setUint16(26, nb.length, true);
            lh.setUint16(28, 0, true);
            parts.push(new Uint8Array(lh.buffer), nb, f.data);
            const ch = new DataView(new ArrayBuffer(46));
            ch.setUint32(0, 0x02014b50, true);
            ch.setUint16(4, 20, true);
            ch.setUint16(6, 20, true);
            ch.setUint16(8, 0x0800, true);
            ch.setUint16(10, 0, true);
            ch.setUint16(12, tm, true);
            ch.setUint16(14, dt, true);
            ch.setUint32(16, crc, true);
            ch.setUint32(20, sz, true);
            ch.setUint32(24, sz, true);
            ch.setUint16(28, nb.length, true);
            ch.setUint32(42, off, true);
            central.push(new Uint8Array(ch.buffer), nb);
            off += 30 + nb.length + sz;
        });
        const cs = central.reduce((a, b) => a + b.length, 0),
            end = new DataView(new ArrayBuffer(22));
        end.setUint32(0, 0x06054b50, true);
        end.setUint16(8, files.length, true);
        end.setUint16(10, files.length, true);
        end.setUint32(12, cs, true);
        end.setUint32(16, off, true);
        return new Blob([...parts, ...central, new Uint8Array(end.buffer)], {
            type: "application/zip",
        });
    }
    async function downloadAll() {
        const btn = $("dlAll"),
            old = btn.textContent;
        btn.disabled = true;
        btn.textContent = "Gerando…";
        try {
            const files = [];
            for (let i = 0; i < canvases.length; i++) {
                const b = await blobOf(canvases[i]);
                files.push({
                    name: fileName(i),
                    data: new Uint8Array(await b.arrayBuffer()),
                });
            }
            const z = makeZip(files),
                a = document.createElement("a");
            a.href = URL.createObjectURL(z);
            a.download = slug(getData().modelo) + "-anuncio-ml.zip";
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        } catch (e) {
            showTaint();
        } finally {
            btn.disabled = false;
            btn.textContent = old;
        }
    }

    /* ---------- editor de recorte ---------- */
    const SL = [
        ["l", "Esquerda", 0, 45, 0.5, "%"],
        ["t", "Topo", 0, 45, 0.5, "%"],
        ["r", "Direita", 0, 45, 0.5, "%"],
        ["b", "Base", 0, 45, 0.5, "%"],
        ["rot", "Rotação", -6, 6, 0.1, "°"],
        ["rad", "Cantos", 0, 12, 0.5, "%"],
    ];
    function buildCards() {
        [
            ["front", "Frente"],
            ["back", "Traseira"],
        ].forEach(([side, title]) => {
            const el = document.createElement("div");
            el.className = "photo";
            el.innerHTML =
                `<header><span>${title}</span><input type="file" id="f_${side}" accept="image/*" style="max-width:200px"></header>
      <canvas id="cv_${side}" width="240" height="300"></canvas>` +
                SL.map(
                    (s) =>
                        `<div class="sl"><span>${s[1]}</span><input type="range" id="${side}_${s[0]}" min="${s[2]}" max="${s[3]}" step="${s[4]}" value="${s[0] === "rad" ? 6 : 0}"><output id="${side}_${s[0]}_o">${s[0] === "rad" ? 6 : 0}${s[5]}</output></div>`,
                ).join("") +
                `<div class="btns"><button class="sm" data-auto="${side}">Auto-recortar</button><button class="sm" data-reset="${side}">Resetar</button></div>`;
            $("cards").appendChild(el);
            $("f_" + side).addEventListener("change", (e) =>
                loadPhoto(side, e.target.files[0]),
            );
            el.addEventListener("dragover", (e) => e.preventDefault());
            el.addEventListener("drop", (e) => {
                e.preventDefault();
                loadPhoto(side, e.dataTransfer.files[0]);
            });
            SL.forEach((s) =>
                $(side + "_" + s[0]).addEventListener("input", () =>
                    readSliders(side),
                ),
            );
            drawCrop(side);
        });
        $("cards").addEventListener("click", (e) => {
            const a =
                    e.target.getAttribute && e.target.getAttribute("data-auto"),
                r =
                    e.target.getAttribute &&
                    e.target.getAttribute("data-reset");
            if (a) {
                e.preventDefault();
                autoCrop(a);
            }
            if (r) {
                e.preventDefault();
                state[r].l = state[r].t = state[r].r = state[r].b = 0;
                state[r].rot = 0;
                state[r].rad = 0.06;
                writeSliders(r);
                changed(r);
            }
        });
    }
    function readSliders(side) {
        const s = state[side];
        ["l", "t", "r", "b"].forEach((k) => {
            s[k] = +$(side + "_" + k).value / 100;
        });
        s.rot = +$(side + "_rot").value;
        s.rad = +$(side + "_rad").value / 100;
        // não deixa o recorte inverter
        if (s.l + s.r > 0.9) {
            s.r = 0.9 - s.l;
        }
        if (s.t + s.b > 0.9) {
            s.b = 0.9 - s.t;
        }
        writeSliders(side);
        changed(side);
    }
    function writeSliders(side) {
        const s = state[side];
        const vals = {
            l: s.l * 100,
            t: s.t * 100,
            r: s.r * 100,
            b: s.b * 100,
            rot: s.rot,
            rad: s.rad * 100,
        };
        SL.forEach((x) => {
            $(side + "_" + x[0]).value = vals[x[0]];
            $(side + "_" + x[0] + "_o").textContent =
                (+vals[x[0]]).toFixed(x[0] === "rot" ? 1 : x[4] < 1 ? 1 : 0) +
                x[5];
        });
    }
    function changed(side) {
        ver++;
        drawCrop(side);
        schedule();
    }
    function drawCrop(side) {
        const s = state[side],
            cv = $("cv_" + side),
            g = cv.getContext("2d");
        g.clearRect(0, 0, cv.width, cv.height);
        if (!s.img) {
            g.fillStyle = "#8a93a0";
            g.font = "13px Inter,sans-serif";
            g.textAlign = "center";
            g.fillText(
                "Envie ou arraste uma foto aqui",
                cv.width / 2,
                cv.height / 2,
            );
            return;
        }
        const iw = s.img.naturalWidth,
            ih = s.img.naturalHeight,
            k = Math.min(cv.width / iw, cv.height / ih),
            ox = (cv.width - iw * k) / 2,
            oy = (cv.height - ih * k) / 2;
        g.drawImage(s.img, ox, oy, iw * k, ih * k);
        const x0 = ox + s.l * iw * k,
            y0 = oy + s.t * ih * k,
            x1 = ox + (1 - s.r) * iw * k,
            y1 = oy + (1 - s.b) * ih * k;
        g.fillStyle = "rgba(0,0,0,.55)";
        g.fillRect(ox, oy, iw * k, y0 - oy);
        g.fillRect(ox, y1, iw * k, oy + ih * k - y1);
        g.fillRect(ox, y0, x0 - ox, y1 - y0);
        g.fillRect(x1, y0, ox + iw * k - x1, y1 - y0);
        g.strokeStyle = "#ff6a1a";
        g.lineWidth = 2;
        g.setLineDash([6, 4]);
        g.strokeRect(x0, y0, x1 - x0, y1 - y0);
        g.setLineDash([]);
    }
    function loadPhoto(side, file) {
        if (!file || !/^image\//.test(file.type)) return;
        const url = URL.createObjectURL(file),
            img = new Image();
        img.onload = () => {
            const s = state[side];
            if (s.url) URL.revokeObjectURL(s.url);
            s.url = url;
            s.img = img;
            s.l = s.t = s.r = s.b = 0;
            s.rot = 0;
            autoCrop(side, true);
        };
        img.src = url;
    }
    function autoCrop(side, silent) {
        const s = state[side];
        if (!s.img) return;
        const iw = s.img.naturalWidth,
            ih = s.img.naturalHeight,
            k = Math.min(1, 420 / Math.max(iw, ih));
        const w = Math.round(iw * k),
            h = Math.round(ih * k),
            c = mk(w, h),
            g = c.getContext("2d", { willReadFrequently: true });
        g.drawImage(s.img, 0, 0, w, h);
        const data = g.getImageData(0, 0, w, h).data;
        const px = (x, y) => {
            const i = (y * w + x) * 4;
            return [data[i], data[i + 1], data[i + 2]];
        };
        const pt = Math.max(2, Math.round(Math.min(w, h) * 0.04)),
            samples = [
                [0, 0],
                [w - pt, 0],
                [0, h - pt],
                [w - pt, h - pt],
            ],
            chan = [[], [], []];
        samples.forEach(([sx, sy]) => {
            for (let y = sy; y < sy + pt; y++)
                for (let x = sx; x < sx + pt; x++) {
                    const p = px(x, y);
                    for (let j = 0; j < 3; j++) chan[j].push(p[j]);
                }
        });
        const bg = chan.map((a) => {
            a.sort((p, q) => p - q);
            return a[a.length >> 1];
        });
        const rowC = new Array(h).fill(0),
            colC = new Array(w).fill(0);
        for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++) {
                const p = px(x, y),
                    dd = Math.hypot(p[0] - bg[0], p[1] - bg[1], p[2] - bg[2]);
                if (dd > 42) {
                    rowC[y]++;
                    colC[x]++;
                }
            }
        const rt = w * 0.25,
            ct = h * 0.25;
        let t = rowC.findIndex((v) => v > rt),
            b = h - 1 - [...rowC].reverse().findIndex((v) => v > rt),
            l = colC.findIndex((v) => v > ct),
            r = w - 1 - [...colC].reverse().findIndex((v) => v > ct);
        const ok =
            t >= 0 &&
            l >= 0 &&
            b > t &&
            r > l &&
            (r - l) / w > 0.2 &&
            (b - t) / h > 0.3;
        if (ok) {
            s.l = Math.max(0, l / w + 0.003);
            s.t = Math.max(0, t / h + 0.003);
            s.r = Math.max(0, 1 - (r + 1) / w + 0.003);
            s.b = Math.max(0, 1 - (b + 1) / h + 0.003);
        }
        writeSliders(side);
        changed(side);
    }

    /* ---------- arquivos fixos (logo e mão) ---------- */
    const missing = [];
    function checkTaint(img) {
        try {
            const g = mk(1, 1).getContext("2d");
            g.drawImage(img, 0, 0);
            g.getImageData(0, 0, 1, 1);
        } catch (e) {
            showTaint();
        }
    }
    function showTaint() {
        $("taintNote").hidden = false;
    }
    function showMissing() {
        const el = $("missNote");
        if (!missing.length) {
            el.hidden = true;
            return;
        }
        el.textContent =
            "Arquivo não encontrado: " +
            missing.join(", ") +
            ". Confira o caminho dentro da pasta do projeto.";
        el.hidden = false;
    }
    function loadAsset(src, cb) {
        const im = new Image();
        im.onload = () => {
            checkTaint(im);
            cb(im);
            ver++;
            schedule();
        };
        im.onerror = () => {
            missing.push(src);
            showMissing();
        };
        im.src = src;
    }
    function handSliders() {
        [
            ["hand_s", "%"],
            ["hand_r", "°"],
            ["hand_x", ""],
            ["hand_y", ""],
            ["cover_s", "%"],
            ["cover_r", "°"],
        ].forEach(([id, u]) => {
            $(id + "_o").textContent = $(id).value + u;
        });
    }

    /* ---------- persistência ---------- */
    const PERSIST = [
        "hand_s",
        "hand_r",
        "hand_x",
        "hand_y",
        "cover_s",
        "cover_r",
        "support",
        "mist",
        "modelo",
        "marca",
        "qual",
        "codigo",
        "cond",
        "moldura",
        "garantia",
        "outros",
        "loja",
        "accent",
        "dark",
        "destaques",
        "t_compat",
        "t_conteudo",
        "t_garantia",
        "t_instal",
        "t_obs",
        "size",
        "fmt",
    ];
    function save() {
        try {
            const o = {
                f: {},
                danos: [...document.querySelectorAll(".dano")].map(
                    (i) => i.checked,
                ),
            };
            PERSIST.forEach((id) => {
                o.f[id] = $(id).value;
            });
            localStorage.setItem("gerador-zyon-v3", JSON.stringify(o));
        } catch (e) {}
    }
    function restore() {
        try {
            const o = JSON.parse(
                localStorage.getItem("gerador-zyon-v3") || "null",
            );
            if (!o) return;
            PERSIST.forEach((id) => {
                const el = $(id);
                if (!el || !o.f || o.f[id] === undefined) return;
                if (
                    el.tagName === "SELECT" &&
                    ![...el.options].some((op) => op.value === o.f[id])
                )
                    return;
                el.value = o.f[id];
            });
            document.querySelectorAll(".dano").forEach((i, n) => {
                i.checked = !!(o.danos && o.danos[n]);
            });
        } catch (e) {}
    }

    /* ---------- início ---------- */
    buildCards();
    buildPreviews();
    restore();
    handSliders();
    document
        .querySelectorAll(
            "input[type=text],select,textarea,input[type=color],.dano",
        )
        .forEach((el) => {
            el.addEventListener("input", () => {
                save();
                schedule();
            });
            el.addEventListener("change", () => {
                save();
                schedule();
            });
        });
    document.querySelectorAll(".hsl").forEach((el) =>
        el.addEventListener("input", () => {
            handSliders();
            save();
            schedule();
        }),
    );
    $("handReset").addEventListener("click", () => {
        const def = { hand_s: 114, hand_r: 11, hand_x: 32, hand_y: -66 };
        Object.keys(def).forEach((k) => {
            $(k).value = def[k];
        });
        handSliders();
        save();
        schedule();
    });
    $("coverFile").addEventListener("change", (e) => {
        const f = e.target.files[0];
        if (!f) return;
        const url = URL.createObjectURL(f),
            im = new Image();
        im.onload = () => {
            const k = Math.min(
                1,
                2000 / Math.max(im.naturalWidth, im.naturalHeight),
            );
            const c = mk(
                Math.round(im.naturalWidth * k),
                Math.round(im.naturalHeight * k),
            );
            c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
            state.cover = c;
            URL.revokeObjectURL(url);
            $("coverReset").hidden = false;
            schedule();
        };
        im.src = url;
    });
    $("coverReset").addEventListener("click", () => {
        state.cover = null;
        $("coverFile").value = "";
        $("coverReset").hidden = true;
        schedule();
    });
    loadAsset(ASSETS.logo, (im) => {
        state.logo = im;
    });
    loadAsset(ASSETS.mao1, (im) => {
        state.hand.a = im;
    });
    loadAsset(ASSETS.mao2, (im) => {
        state.hand.b = im;
    });
    $("dlAll").addEventListener("click", downloadAll);
    renderAll();
    const fontJobs = [
        '800 100px "Barlow Condensed"',
        '700 30px "Barlow Condensed"',
        "500 20px Inter",
        "600 20px Inter",
        "700 20px Inter",
    ].map((f) => (document.fonts ? document.fonts.load(f) : Promise.resolve()));
    Promise.all(fontJobs)
        .catch(() => {})
        .then(() => {
            ver++;
            renderAll();
        });
    window.__gen = { renderAll, canvases };
})();
