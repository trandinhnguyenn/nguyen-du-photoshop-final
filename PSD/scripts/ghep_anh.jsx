#target photoshop
// =====================================================================
//  Ghép ảnh người (Select Subject) vào phong cảnh — dựng PSD nhiều layer
//  Cấu hình từng nước nằm trong jobs.jsx  (biến JOBS)
//  Có thể chạy riêng 1 nước: đặt biến ONLY = "nhat-ban" trước khi #include
// =====================================================================
app.bringToFront();
var ROOT = "C:/HK1-26/DHUD/";
$.evalFile(new File(ROOT + "PSD/scripts/jobs.jsx"));
var LOG = new File(ROOT + "PSD/scripts/log.txt");
var log = [];
function L(m) { log.push(m); }
function cTID(s) { return charIDToTypeID(s); }
function sTID(s) { return stringIDToTypeID(s); }
function rgb(a) { var c = new SolidColor(); c.rgb.red = a[0]; c.rgb.green = a[1]; c.rgb.blue = a[2]; return c; }
function rgbDesc(a) { var d = new ActionDescriptor(); d.putDouble(cTID("Rd  "), a[0]); d.putDouble(cTID("Grn "), a[1]); d.putDouble(cTID("Bl  "), a[2]); return d; }

// ---------- Action Manager helpers ----------
function selectSubject() {
    var d = new ActionDescriptor();
    d.putBoolean(sTID("sampleAllLayers"), false);
    executeAction(sTID("autoCutout"), d, DialogModes.NO);
}
function selectAndMask(shift) {
    // Select and Mask (Refine Edge): radius thông minh, làm mượt, feather, dịch biên
    try {
        var d = new ActionDescriptor();
        d.putUnitDouble(sTID("smartBrushRadius"), cTID("#Pxl"), 4);
        d.putInteger(sTID("smartBrushSmooth"), 3);
        d.putUnitDouble(sTID("smartBrushFeather"), cTID("#Pxl"), 0.6);
        d.putUnitDouble(sTID("smartBrushContrast"), cTID("#Prc"), 10);
        d.putUnitDouble(sTID("smartBrushShiftEdge"), cTID("#Prc"), shift);
        d.putBoolean(sTID("sampleAllLayers"), false);
        d.putBoolean(sTID("smartBrushUseSmartRadius"), true);
        d.putBoolean(sTID("smartBrushDecontaminate"), false);
        d.putEnumerated(sTID("refineEdgeOutput"), sTID("refineEdgeOutput"), sTID("selectionOutputToSelection"));
        executeAction(sTID("smartBrushWorkspace"), d, DialogModes.NO);
        L("  select and mask ok");
    } catch (e) {
        L("  select and mask fallback: " + e);
        app.activeDocument.selection.contract(1);
        app.activeDocument.selection.feather(0.8);
    }
}
function addMaskFromSelection() {
    var d = new ActionDescriptor();
    d.putClass(cTID("Nw  "), cTID("Chnl"));
    var r = new ActionReference(); r.putEnumerated(cTID("Chnl"), cTID("Chnl"), cTID("Msk "));
    d.putReference(cTID("At  "), r);
    d.putEnumerated(cTID("Usng"), cTID("UsrM"), cTID("RvlS"));
    executeAction(cTID("Mk  "), d, DialogModes.NO);
}
function loadMaskSelection() {
    var d = new ActionDescriptor();
    var r = new ActionReference(); r.putProperty(cTID("Chnl"), cTID("fsel"));
    d.putReference(cTID("null"), r);
    var r2 = new ActionReference(); r2.putEnumerated(cTID("Chnl"), cTID("Chnl"), cTID("Msk "));
    d.putReference(cTID("T   "), r2);
    executeAction(cTID("setd"), d, DialogModes.NO);
}
function selectRGB() {
    var d = new ActionDescriptor(); var r = new ActionReference();
    r.putEnumerated(cTID("Chnl"), cTID("Chnl"), cTID("RGB "));
    d.putReference(cTID("null"), r);
    executeAction(cTID("slct"), d, DialogModes.NO);
}
function makeAdj(name, typeKey, clip) {
    var d = new ActionDescriptor();
    var r = new ActionReference(); r.putClass(cTID("AdjL"));
    d.putReference(cTID("null"), r);
    var u = new ActionDescriptor();
    u.putString(cTID("Nm  "), name);
    if (clip) u.putBoolean(cTID("Grup"), true);
    u.putClass(cTID("Type"), typeKey);
    d.putObject(cTID("Usng"), cTID("AdjL"), u);
    executeAction(cTID("Mk  "), d, DialogModes.NO);
}
function setAdj(typeKey, desc) {
    var d = new ActionDescriptor();
    var r = new ActionReference(); r.putEnumerated(cTID("AdjL"), cTID("Ordn"), cTID("Trgt"));
    d.putReference(cTID("null"), r);
    d.putObject(cTID("T   "), typeKey, desc);
    executeAction(cTID("setd"), d, DialogModes.NO);
}
function curves(name, pts, clip) {
    makeAdj(name, cTID("Crvs"), clip);
    var c = new ActionDescriptor();
    c.putEnumerated(sTID("presetKind"), sTID("presetKindType"), sTID("presetKindCustom"));
    var list = new ActionList(), ch = new ActionDescriptor(), ref = new ActionReference();
    ref.putEnumerated(cTID("Chnl"), cTID("Chnl"), cTID("Cmps"));
    ch.putReference(cTID("Chnl"), ref);
    var pl = new ActionList();
    for (var i = 0; i < pts.length; i++) { var p = new ActionDescriptor(); p.putDouble(cTID("Hrzn"), pts[i][0]); p.putDouble(cTID("Vrtc"), pts[i][1]); pl.putObject(cTID("Pnt "), p); }
    ch.putList(cTID("Crv "), pl);
    list.putObject(cTID("CrvA"), ch);
    c.putList(cTID("Adjs"), list);
    setAdj(cTID("Crvs"), c);
}
function colorBalance(name, cb, clip) {
    makeAdj(name, cTID("ClrB"), clip);
    var c = new ActionDescriptor();
    function lst(a) { var l = new ActionList(); l.putInteger(a[0]); l.putInteger(a[1]); l.putInteger(a[2]); return l; }
    c.putList(cTID("ShdL"), lst(cb.s)); c.putList(cTID("MdtL"), lst(cb.m)); c.putList(cTID("HghL"), lst(cb.h));
    c.putBoolean(cTID("PrsL"), true);
    setAdj(cTID("ClrB"), c);
}
function vibrance(name, v, s, clip) {
    makeAdj(name, sTID("vibrance"), clip);
    var c = new ActionDescriptor();
    c.putInteger(sTID("vibrance"), v); c.putInteger(cTID("Strt"), s);
    setAdj(sTID("vibrance"), c);
}
function photoFilter(name, col, density, clip) {
    // Photo Filter phải tạo kèm thông số ngay trong lệnh Make
    var c = new ActionDescriptor(), sc = rgb(col), lab = new ActionDescriptor();
    lab.putDouble(cTID("Lmnc"), sc.lab.l); lab.putDouble(cTID("A   "), sc.lab.a); lab.putDouble(cTID("B   "), sc.lab.b);
    c.putObject(cTID("Clr "), cTID("LbCl"), lab);
    c.putInteger(cTID("Dnst"), density);
    c.putBoolean(cTID("PrsL"), true);
    var d = new ActionDescriptor();
    var r = new ActionReference(); r.putClass(cTID("AdjL"));
    d.putReference(cTID("null"), r);
    var u = new ActionDescriptor();
    u.putString(cTID("Nm  "), name);
    if (clip) u.putBoolean(cTID("Grup"), true);
    u.putObject(cTID("Type"), sTID("photoFilter"), c);
    d.putObject(cTID("Usng"), cTID("AdjL"), u);
    executeAction(cTID("Mk  "), d, DialogModes.NO);
}
function hueSat(name, hue, sat, light, clip) {
    makeAdj(name, cTID("HStr"), clip);
    var c = new ActionDescriptor();
    c.putEnumerated(sTID("presetKind"), sTID("presetKindType"), sTID("presetKindCustom"));
    c.putBoolean(cTID("Clrz"), false);
    var l = new ActionList(), a = new ActionDescriptor();
    a.putInteger(cTID("H   "), hue); a.putInteger(cTID("Strt"), sat); a.putInteger(cTID("Lght"), light);
    l.putObject(cTID("Hst2"), a);
    c.putList(cTID("Adjs"), l);
    setAdj(cTID("HStr"), c);
}
function gradientFill(name, cols, angle, clip) {
    // cols: [[r,g,b,opacity%, location 0..100], ...]
    var grad = new ActionDescriptor();
    grad.putString(cTID("Nm  "), "Custom");
    grad.putEnumerated(cTID("GrdF"), cTID("GrdF"), cTID("CstS"));
    grad.putDouble(cTID("Intr"), 4096);
    var cl = new ActionList(), tl = new ActionList();
    for (var i = 0; i < cols.length; i++) {
        var s = new ActionDescriptor();
        s.putObject(cTID("Clr "), cTID("RGBC"), rgbDesc(cols[i]));
        s.putEnumerated(cTID("Type"), cTID("Clry"), cTID("UsrS"));
        s.putInteger(cTID("Lctn"), Math.round(cols[i][4] * 40.96));
        s.putInteger(cTID("Mdpn"), 50);
        cl.putObject(cTID("Clrt"), s);
        var t = new ActionDescriptor();
        t.putUnitDouble(cTID("Opct"), cTID("#Prc"), cols[i][3]);
        t.putInteger(cTID("Lctn"), Math.round(cols[i][4] * 40.96));
        t.putInteger(cTID("Mdpn"), 50);
        tl.putObject(cTID("TrnS"), t);
    }
    grad.putList(cTID("Clrs"), cl); grad.putList(cTID("Trns"), tl);
    var g = new ActionDescriptor();
    g.putUnitDouble(cTID("Angl"), cTID("#Ang"), angle);
    g.putEnumerated(cTID("Type"), cTID("GrdT"), cTID("Lnr "));
    g.putObject(cTID("Grad"), cTID("Grdn"), grad);
    var d = new ActionDescriptor();
    var r = new ActionReference(); r.putClass(sTID("contentLayer"));
    d.putReference(cTID("null"), r);
    var u = new ActionDescriptor();
    u.putString(cTID("Nm  "), name);
    if (clip) u.putBoolean(cTID("Grup"), true);
    u.putObject(cTID("Type"), sTID("gradientLayer"), g);
    d.putObject(cTID("Usng"), sTID("contentLayer"), u);
    executeAction(cTID("Mk  "), d, DialogModes.NO);
    return app.activeDocument.activeLayer;
}
function layerStyle(opts) {
    var d = new ActionDescriptor();
    var r = new ActionReference(); r.putProperty(cTID("Prpr"), cTID("Lefx")); r.putEnumerated(cTID("Lyr "), cTID("Ordn"), cTID("Trgt"));
    d.putReference(cTID("null"), r);
    var fx = new ActionDescriptor();
    fx.putUnitDouble(cTID("Scl "), cTID("#Prc"), 100);
    if (opts.shadow) {
        var ds = new ActionDescriptor();
        ds.putBoolean(cTID("enab"), true);
        ds.putEnumerated(cTID("Md  "), cTID("BlnM"), cTID("Mltp"));
        ds.putObject(cTID("Clr "), cTID("RGBC"), rgbDesc([0, 0, 0]));
        ds.putUnitDouble(cTID("Opct"), cTID("#Prc"), 65);
        ds.putBoolean(cTID("uglg"), false);
        ds.putUnitDouble(cTID("lagl"), cTID("#Ang"), 120);
        ds.putUnitDouble(cTID("Dstn"), cTID("#Pxl"), 6);
        ds.putUnitDouble(cTID("Ckmt"), cTID("#Pxl"), 0);
        ds.putUnitDouble(cTID("blur"), cTID("#Pxl"), 16);
        fx.putObject(cTID("DrSh"), cTID("DrSh"), ds);
    }
    if (opts.glow) {
        var og = new ActionDescriptor();
        og.putBoolean(cTID("enab"), true);
        og.putEnumerated(cTID("Md  "), cTID("BlnM"), cTID("Scrn"));
        og.putObject(cTID("Clr "), cTID("RGBC"), rgbDesc(opts.glow));
        og.putUnitDouble(cTID("Opct"), cTID("#Prc"), 80);
        og.putUnitDouble(cTID("Ckmt"), cTID("#Pxl"), 0);
        og.putUnitDouble(cTID("blur"), cTID("#Pxl"), 22);
        fx.putObject(cTID("OrGl"), cTID("OrGl"), og);
    }
    if (opts.stroke) {
        var st = new ActionDescriptor();
        st.putBoolean(cTID("enab"), true);
        st.putEnumerated(cTID("Styl"), cTID("FStl"), cTID("OutF"));
        st.putEnumerated(cTID("PntT"), cTID("FrFl"), cTID("SClr"));
        st.putEnumerated(cTID("Md  "), cTID("BlnM"), cTID("Nrml"));
        st.putUnitDouble(cTID("Opct"), cTID("#Prc"), 100);
        st.putUnitDouble(cTID("Sz  "), cTID("#Pxl"), 2);
        st.putObject(cTID("Clr "), cTID("RGBC"), rgbDesc(opts.stroke));
        fx.putObject(cTID("FrFX"), cTID("FrFX"), st);
    }
    d.putObject(cTID("T   "), cTID("Lefx"), fx);
    executeAction(cTID("setd"), d, DialogModes.NO);
}
function lensFlare(x, y, bright) {
    var d = new ActionDescriptor();
    d.putInteger(cTID("Brgh"), bright);
    var p = new ActionDescriptor(); p.putUnitDouble(cTID("Hrzn"), cTID("#Pxl"), x); p.putUnitDouble(cTID("Vrtc"), cTID("#Pxl"), y);
    d.putObject(cTID("FlrC"), cTID("Pnt "), p);
    d.putEnumerated(cTID("Lns "), cTID("Lns "), cTID("Nkn1"));
    executeAction(cTID("LnsF"), d, DialogModes.NO);
}
function toSmartObject() { executeAction(sTID("newPlacedLayer"), undefined, DialogModes.NO); }
function ellipseSel(doc, cx, cy, rx, ry, rot, add) {
    var pts = [], n = Math.max(18, Math.min(120, Math.round(Math.max(rx, ry) / 3)));
    for (var i = 0; i < n; i++) {
        var a = (i / n) * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
        pts.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
    }
    doc.selection.select(pts, add ? SelectionType.EXTEND : SelectionType.REPLACE, 0, true);
}
// Hạt hiệu ứng: cánh hoa / lá / bokeh / tuyết
var seed = 7;
function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
function particles(doc, name, p, front) {
    var ly = doc.artLayers.add(); ly.name = name;
    var W = doc.width.as("px"), H = doc.height.as("px");
    var n = front ? Math.round(p.count / 3) : p.count;
    for (var c = 0; c < p.colors.length; c++) {
        var any = false;
        for (var i = c; i < n; i += p.colors.length) {
            var x = rnd() * W, y = rnd() * H * (p.yMax || 1);
            var s = (p.size[0] + rnd() * (p.size[1] - p.size[0])) * (front ? 2.2 : 1);
            ellipseSel(doc, x, y, s, s * (p.ratio || 1), rnd() * Math.PI, any);
            any = true;
        }
        if (any) { doc.selection.fill(rgb(p.colors[c])); doc.selection.deselect(); }
    }
    if (p.motion) ly.applyMotionBlur(p.motion[0], front ? p.motion[1] * 2 : p.motion[1]);
    ly.applyGaussianBlur(front ? p.blur * 4 : p.blur);
    if (p.mode == "screen") ly.blendMode = BlendMode.SCREEN;
    ly.opacity = front ? 75 : (p.opacity || 90);
    return ly;
}
function fitCover(doc, W, H) {
    var w = doc.width.as("px"), h = doc.height.as("px");
    var k = Math.max(W / w, H / h);
    doc.resizeImage(UnitValue(Math.round(w * k), "px"), UnitValue(Math.round(h * k), "px"), 72, ResampleMethod.BICUBIC);
    doc.resizeCanvas(UnitValue(W, "px"), UnitValue(H, "px"), AnchorPosition.MIDDLECENTER);
}
function saveJPG(doc, path, q) {
    var o = new JPEGSaveOptions(); o.quality = q || 10; o.embedColorProfile = true;
    doc.saveAs(new File(path), o, true, Extension.LOWERCASE);
}
function newGroup(doc, name) { var g = doc.layerSets.add(); g.name = name; return g; }
function bounds(ly) { var b = ly.bounds; return [b[0].as("px"), b[1].as("px"), b[2].as("px"), b[3].as("px")]; }

function intersectRegion(d, reg) {
    // Giữ lại phần vùng chọn nằm trong dải [reg0, reg1] theo chiều ngang (tách ảnh nhóm thành nhiều phần)
    if (!reg) return;
    var w = d.width.as("px"), h = d.height.as("px");
    d.selection.select([[reg[0] * w, 0], [reg[1] * w, 0], [reg[1] * w, h], [reg[0] * w, h]], SelectionType.INTERSECT);
}
function fadeEdge(doc, b, side, fw, H) {
    var fx0 = side == "right" ? b[2] - fw : b[0] - 10, fx1 = side == "right" ? b[2] + 10 : b[0] + fw;
    doc.selection.select([[fx0, 0], [fx1, 0], [fx1, H], [fx0, H]]);
    doc.selection.feather(Math.round(fw / 2));
    var md = new ActionDescriptor(), mr = new ActionReference();
    mr.putEnumerated(cTID("Chnl"), cTID("Chnl"), cTID("Msk "));
    md.putReference(cTID("null"), mr);
    executeAction(cTID("slct"), md, DialogModes.NO);
    doc.selection.fill(rgb([0, 0, 0]));
    doc.selection.deselect();
    selectRGB();
}

// ---------- Dựng 1 nước ----------
function buildJob(job) {
    var W = job.W || 1200, H = job.H || 1600;
    L("== " + job.id);
    // 1. Nền phong cảnh
    var doc = app.open(new File(ROOT + "anh/" + job.dir + "/" + job.bg));
    if (doc.mode != DocumentMode.RGB) doc.changeMode(ChangeMode.RGB);
    doc.flatten();
    fitCover(doc, W, H);
    saveJPG(doc, ROOT + "WebDuLich/wwwroot/img/" + job.id + "-before.jpg", 9);
    var bg = doc.backgroundLayer;
    bg.isBackgroundLayer = false;
    bg.name = "Phong cảnh gốc (Smart Object)";
    toSmartObject();
    bg = doc.activeLayer;
    try { bg.applyUnSharpMask(60, 1.2, 2); L("  smart filter ok"); } catch (e) { L("  smart filter: " + e); }
    // Làm mờ hậu cảnh (Gaussian Blur smart filter) tạo chiều sâu trường ảnh, người nổi bật hơn
    if (job.bgBlur) { try { bg.applyGaussianBlur(job.bgBlur); } catch (e) { L("  bg blur: " + e); } }

    // 2. Mở ảnh người, Select Subject + Select and Mask, tạo Layer Mask
    var pdoc = app.open(new File(ROOT + "anh/" + job.dir + "/" + job.person));
    if (pdoc.mode != DocumentMode.RGB) pdoc.changeMode(ChangeMode.RGB);
    pdoc.flatten();
    var pl = pdoc.backgroundLayer; pl.isBackgroundLayer = false; pl.name = "Nhân vật (Select Subject)";
    selectSubject();
    selectAndMask(job.shiftEdge || -15);
    intersectRegion(pdoc, job.region);
    addMaskFromSelection();
    if (job.flip) pdoc.flipCanvas(Direction.HORIZONTAL);
    app.activeDocument = pdoc;
    var person = pl.duplicate(doc, ElementPlacement.PLACEATBEGINNING);
    pdoc.close(SaveOptions.DONOTSAVECHANGES);
    app.activeDocument = doc;

    // 3. Nhóm NỀN
    var gBg = newGroup(doc, "01 NỀN PHONG CẢNH");
    bg.move(gBg, ElementPlacement.INSIDE);
    doc.activeLayer = bg;
    if (job.bgCurves) curves("Curves nền", job.bgCurves, false);
    if (job.bgVib) vibrance("Vibrance nền", job.bgVib[0], job.bgVib[1], false);
    if (job.fx && job.fx.behind) { var pb = particles(doc, job.fx.name + " (sau người)", job.fx, false); pb.move(gBg, ElementPlacement.PLACEATBEGINNING); }

    // 4. Nhóm NHÂN VẬT
    var gP = newGroup(doc, "02 NHÂN VẬT");
    gP.move(gBg, ElementPlacement.PLACEBEFORE);
    person.move(gP, ElementPlacement.INSIDE);
    doc.activeLayer = person;
    // co giãn và đặt vị trí: chiều cao = personH * H, chân tại (x, footY)
    var b = bounds(person), ph = b[3] - b[1];
    var k = (job.personH * H) / ph * 100;
    person.resize(k, k, AnchorPosition.MIDDLECENTER);
    b = bounds(person);
    person.translate(job.x * W - (b[0] + b[2]) / 2, job.footY * H - b[3]);
    b = bounds(person);
    L("  person bounds " + b.join(","));
    // Làm mờ dần mép ảnh người bị cắt (vẽ đen lên Layer Mask bằng vùng chọn feather)
    if (job.fadeLeft2) fadeEdge(doc, b, "left", job.fadeLeft2, H);
    if (job.fadeRight || job.fadeLeft) {
        var fw = job.fadeRight || job.fadeLeft;
        var fx0 = job.fadeRight ? b[2] - fw : b[0] - 10, fx1 = job.fadeRight ? b[2] + 10 : b[0] + fw;
        doc.selection.select([[fx0, 0], [fx1, 0], [fx1, H], [fx0, H]]);
        doc.selection.feather(Math.round(fw / 2));
        var md = new ActionDescriptor(), mr = new ActionReference();
        mr.putEnumerated(cTID("Chnl"), cTID("Chnl"), cTID("Msk "));
        md.putReference(cTID("null"), mr);
        executeAction(cTID("slct"), md, DialogModes.NO);
        doc.selection.fill(rgb([0, 0, 0]));
        doc.selection.deselect();
        selectRGB();
        L("  fade edge ok");
    }

    // Bóng đổ: lấy hình người từ mask, tô đen, lật xuống mặt đất, làm mờ
    if (job.shadow !== false) {
    loadMaskSelection();
    var sh = doc.artLayers.add(); sh.name = "Bóng đổ (Multiply)";
    doc.selection.fill(rgb([20, 15, 10])); doc.selection.deselect();
    sh.move(person, ElementPlacement.PLACEAFTER);
    var sd = job.shadow || {};
    sh.resize(sd.w || 100, -(sd.len || 28), AnchorPosition.BOTTOMCENTER);
    sh.translate(sd.dx || 0, 0);
    sh.applyGaussianBlur(sd.blur || 10);
    sh.blendMode = BlendMode.MULTIPLY; sh.opacity = sd.opacity || 45;
    // Bóng tiếp xúc (contact shadow) dưới chân
    doc.activeLayer = sh;
    var cs = doc.artLayers.add(); cs.name = "Bóng tiếp xúc chân";
    ellipseSel(doc, (b[0] + b[2]) / 2, b[3] - 2, (b[2] - b[0]) * 0.42, (b[3] - b[1]) * 0.018 + 4, 0, false);
    doc.selection.fill(rgb([0, 0, 0])); doc.selection.deselect();
    cs.applyGaussianBlur(8); cs.blendMode = BlendMode.MULTIPLY; cs.opacity = 70;
    selectRGB();
    }

    // Adjustment layer clip vào người để khớp ánh sáng / màu với nền
    doc.activeLayer = person;
    try { doc.selection.deselect(); } catch (e) {}
    try { selectRGB(); } catch (e) {}
    curves("Curves sáng tối (clip)", job.curves || [[0, 0], [128, 128], [255, 255]], true);
    colorBalance("Color Balance khớp màu (clip)", job.cb || { s: [0, 0, 0], m: [0, 0, 0], h: [0, 0, 0] }, true);
    vibrance("Vibrance (clip)", job.vib ? job.vib[0] : 0, job.vib ? job.vib[1] : 0, true);
    if (job.filter) photoFilter("Photo Filter (clip)", job.filter.color, job.filter.density, true);
    // Ánh sáng hướng (rim light) bằng gradient fill clip, blend Soft Light / Screen
    if (job.rim) {
        var rl = gradientFill("Ánh sáng hắt (Gradient clip)", [[job.rim.color[0], job.rim.color[1], job.rim.color[2], 100, 0], [job.rim.color[0], job.rim.color[1], job.rim.color[2], 0, 60]], job.rim.angle, true);
        rl.blendMode = job.rim.mode == "screen" ? BlendMode.SCREEN : (job.rim.mode == "overlay" ? BlendMode.OVERLAY : BlendMode.SOFTLIGHT);
        rl.opacity = job.rim.opacity;
    }

    // Người thứ 2, 3... (tách ảnh gốc thành nhiều phần, Select Subject riêng từng phần)
    if (job.extras) for (var xi = 0; xi < job.extras.length; xi++) {
        var ex = job.extras[xi];
        var xd = app.open(new File(ROOT + "anh/" + job.dir + "/" + ex.person));
        if (xd.mode != DocumentMode.RGB) xd.changeMode(ChangeMode.RGB);
        xd.flatten();
        var xl = xd.backgroundLayer; xl.isBackgroundLayer = false; xl.name = ex.name || ("Nhân vật " + (xi + 2) + " (Select Subject lần " + (xi + 2) + ")");
        selectSubject(); selectAndMask(job.shiftEdge || -15); intersectRegion(xd, ex.region); addMaskFromSelection();
        var p2 = xl.duplicate(doc, ElementPlacement.PLACEATBEGINNING);
        xd.close(SaveOptions.DONOTSAVECHANGES);
        app.activeDocument = doc;
        p2.move(gP, ElementPlacement.PLACEATBEGINNING);
        var eb = bounds(p2), ek = (ex.personH * H) / (eb[3] - eb[1]) * 100;
        p2.resize(ek, ek, AnchorPosition.MIDDLECENTER);
        eb = bounds(p2);
        p2.translate(ex.x * W - (eb[0] + eb[2]) / 2, ex.footY * H - eb[3]);
        eb = bounds(p2);
        L("  extra " + xi + " bounds " + eb.join(","));
        doc.activeLayer = p2;
        if (ex.fadeRight) fadeEdge(doc, eb, "right", ex.fadeRight, H);
        if (ex.fadeLeft) fadeEdge(doc, eb, "left", ex.fadeLeft, H);
        doc.activeLayer = p2;
        try { selectRGB(); } catch (e) {}
        curves("Curves người " + (xi + 2) + " (clip)", job.curves || [[0, 0], [128, 128], [255, 255]], true);
        colorBalance("Color Balance người " + (xi + 2) + " (clip)", job.cb || { s: [0, 0, 0], m: [0, 0, 0], h: [0, 0, 0] }, true);
        if (job.rim) {
            var rl2 = gradientFill("Ánh sáng hắt người " + (xi + 2) + " (clip)", [[job.rim.color[0], job.rim.color[1], job.rim.color[2], 100, 0], [job.rim.color[0], job.rim.color[1], job.rim.color[2], 0, 60]], job.rim.angle, true);
            rl2.blendMode = job.rim.mode == "screen" ? BlendMode.SCREEN : (job.rim.mode == "overlay" ? BlendMode.OVERLAY : BlendMode.SOFTLIGHT);
            rl2.opacity = job.rim.opacity;
        }
    }

    // 5. Nhóm HIỆU ỨNG (trên người)
    var gFx = newGroup(doc, "03 HIỆU ỨNG & TÔNG MÀU");
    gFx.move(gP, ElementPlacement.PLACEBEFORE);
    doc.activeLayer = gFx;
    var tone = gradientFill("Tông màu tổng (Gradient Map giả, Soft Light)", job.tone, 90, false);
    tone.move(gFx, ElementPlacement.INSIDE);
    tone.blendMode = BlendMode.SOFTLIGHT; tone.opacity = job.toneOpacity || 35;
    doc.activeLayer = tone;
    curves("Curves tương phản toàn ảnh", [[0, 8], [64, 58], [192, 200], [255, 250]], false);
    if (job.fx && job.fx.front) { var pf = particles(doc, job.fx.name + " (trước người, mờ sâu)", job.fx, true); pf.move(gFx, ElementPlacement.PLACEATBEGINNING); }
    if (job.flare) {
        var fl = doc.artLayers.add(); fl.name = "Lens Flare (Screen)";
        doc.selection.selectAll(); doc.selection.fill(rgb([0, 0, 0])); doc.selection.deselect();
        try { lensFlare(job.flare[0] * W, job.flare[1] * H, job.flare[2] || 110); } catch (e) { L("  flare: " + e); }
        fl.blendMode = BlendMode.SCREEN; fl.opacity = 85;
        fl.move(gFx, ElementPlacement.PLACEATBEGINNING);
    }
    // Vignette
    var vg = doc.artLayers.add(); vg.name = "Vignette";
    doc.selection.selectAll(); doc.selection.fill(rgb([0, 0, 0]));
    ellipseSel(doc, W / 2, H / 2, W * 0.62, H * 0.66, 0, false);
    doc.selection.feather(Math.round(W / 10)); doc.selection.clear(); doc.selection.deselect();
    vg.blendMode = BlendMode.MULTIPLY; vg.opacity = job.vignette || 55;
    vg.move(gFx, ElementPlacement.PLACEATBEGINNING);

    // 6. Nhóm CHỮ
    var gT = newGroup(doc, "04 CHỮ");
    gT.move(gFx, ElementPlacement.PLACEBEFORE);
    function txt(content, size, font, color, x, y, track) {
        var t = gT.artLayers.add(); t.kind = LayerKind.TEXT;
        var ti = t.textItem;
        ti.contents = content; ti.size = UnitValue(size, "px");
        try { ti.font = font; } catch (e) { ti.font = "ArialMT"; }
        ti.color = rgb(color); ti.position = [UnitValue(x, "px"), UnitValue(y, "px")];
        if (track) ti.tracking = track;
        if (job.textRight) ti.justification = Justification.RIGHT;
        return t;
    }
    var tx = job.textRight ? W * 0.94 : W * 0.06, ty = (job.textY || 0.14) * H, ts = job.titleSize || W * 0.12;
    var t1 = txt(job.title, ts, "Georgia-Bold", job.textColor || [255, 255, 255], tx, ty, -20);
    t1.name = "Tiêu đề: " + job.title; doc.activeLayer = t1; layerStyle({ shadow: true, glow: job.glow });
    var t2 = txt(job.sub, W * 0.026, "ArialMT", [255, 255, 255], tx, ty + W * 0.055, 150);
    t2.name = "Phụ đề"; doc.activeLayer = t2; layerStyle({ shadow: true });

    // 7. Lưu PSD + xuất JPG cho website
    var psd = new File(ROOT + "PSD/" + job.file + ".psd");
    var po = new PhotoshopSaveOptions(); po.layers = true; po.maximizeCompatibility = true;
    doc.saveAs(psd, po, false, Extension.LOWERCASE);
    saveJPG(doc, ROOT + "WebDuLich/wwwroot/img/" + job.id + "-after.jpg", 10);
    L("  saved " + psd.fsName + " layers=" + doc.layers.length);
    doc.close(SaveOptions.DONOTSAVECHANGES);
}

var oldRuler = app.preferences.rulerUnits, oldType = app.preferences.typeUnits, oldDlg = app.displayDialogs;
app.preferences.rulerUnits = Units.PIXELS; app.preferences.typeUnits = TypeUnits.PIXELS; app.displayDialogs = DialogModes.NO;
try {
    for (var j = 0; j < JOBS.length; j++) {
        if (typeof ONLY != "undefined" && ONLY && ("," + ONLY + ",").indexOf("," + JOBS[j].id + ",") < 0) continue;
        var nDocs = app.documents.length;
        try { buildJob(JOBS[j]); } catch (e) {
            L("  ERROR " + JOBS[j].id + " line " + e.line + ": " + e);
            while (app.documents.length > nDocs) app.activeDocument.close(SaveOptions.DONOTSAVECHANGES);
        }
    }
} finally {
    app.preferences.rulerUnits = oldRuler; app.preferences.typeUnits = oldType; app.displayDialogs = oldDlg;
    L("DONE");
    LOG.encoding = "UTF-8"; LOG.open("w"); LOG.write(log.join("\n")); LOG.close();
}
