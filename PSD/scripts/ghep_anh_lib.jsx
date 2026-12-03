var log = log || []; function L(m) { log.push(m); }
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

