#target photoshop
// Logo "Nguyên Du" — nhiều layer: nền tròn gradient, vòng tròn viền, chữ có Layer Style, máy bay, đường bay
app.bringToFront();
#include "C:/HK1-26/DHUD/PSD/scripts/ghep_anh_lib.jsx"
(function () {
    var R = "C:/HK1-26/DHUD/";
    var oldR = app.preferences.rulerUnits; app.preferences.rulerUnits = Units.PIXELS; app.preferences.typeUnits = TypeUnits.PIXELS;
    app.displayDialogs = DialogModes.NO;
    var S = 1000;
    var doc = app.documents.add(S, S, 72, "Logo_NguyenDu", NewDocumentMode.RGB, DocumentFill.TRANSPARENT);
    // Nền tròn gradient
    var gBg = doc.layerSets.add(); gBg.name = "01 NỀN HUY HIỆU";
    var circle = gBg.artLayers.add(); circle.name = "Hình tròn nền";
    ellipseSel(doc, S / 2, S / 2, 440, 440, 0, false);
    doc.selection.fill(rgb([255, 122, 69])); doc.selection.deselect();
    doc.activeLayer = circle;
    var gr = gradientFill("Gradient cam-hồng (clip)", [[255, 209, 102, 100, 0], [255, 77, 109, 100, 100]], 45, true);
    var ring = gBg.artLayers.add(); ring.name = "Vòng viền trắng";
    ring.move(gr, ElementPlacement.PLACEBEFORE);
    ellipseSel(doc, S / 2, S / 2, 400, 400, 0, false);
    doc.selection.stroke(rgb([255, 255, 255]), 8, StrokeLocation.CENTER);
    doc.selection.deselect();
    ring.opacity = 70;
    // Đường bay chấm (cung tròn)
    var path = gBg.artLayers.add(); path.name = "Đường bay chấm";
    path.move(ring, ElementPlacement.PLACEBEFORE);
    for (var i = 0; i < 16; i++) {
        var a = Math.PI * (1.05 + i * 0.055);
        ellipseSel(doc, S / 2 + Math.cos(a) * 300, S / 2 + 120 + Math.sin(a) * 170, 7, 7, 0, i > 0);
    }
    doc.selection.fill(rgb([255, 255, 255])); doc.selection.deselect();

    // Chữ
    var gT = doc.layerSets.add(); gT.name = "02 CHỮ";
    function txt(c, size, font, col, y, track) {
        var t = gT.artLayers.add(); t.kind = LayerKind.TEXT;
        var ti = t.textItem; ti.contents = c; ti.size = UnitValue(size, "px");
        try { ti.font = font; } catch (e) { ti.font = "ArialMT"; }
        ti.color = rgb(col); ti.justification = Justification.CENTER;
        ti.position = [UnitValue(S / 2, "px"), UnitValue(y, "px")];
        if (track) ti.tracking = track;
        t.name = c; return t;
    }
    var plane = txt("✈", 200, "SegoeUISymbol", [255, 255, 255], 430, 0); plane.name = "Máy bay";
    doc.activeLayer = plane; layerStyle({ shadow: true });
    var t1 = txt("Nguyên Du", 128, "Georgia-BoldItalic", [255, 255, 255], 615, -10);
    doc.activeLayer = t1; layerStyle({ shadow: true, stroke: [120, 30, 40] });
    var t2 = txt("NHẬT KÝ DU LỊCH · ĐÌNH NGUYÊN", 28, "ArialMT", [255, 255, 255], 690, 150);
    doc.activeLayer = t2; layerStyle({ shadow: true });

    var po = new PhotoshopSaveOptions(); po.layers = true;
    doc.saveAs(new File(R + "PSD/00_Logo.psd"), po, true, Extension.LOWERCASE);
    // PNG trong suốt cho website
    var dup = doc.duplicate("logo_png", true);
    dup.resizeImage(UnitValue(256, "px"), UnitValue(256, "px"), 72, ResampleMethod.BICUBIC);
    var png = new PNGSaveOptions();
    dup.saveAs(new File(R + "WebDuLich/wwwroot/img/logo.png"), png, true, Extension.LOWERCASE);
    dup.close(SaveOptions.DONOTSAVECHANGES);
    doc.close(SaveOptions.DONOTSAVECHANGES);
    app.preferences.rulerUnits = oldR;
})();
