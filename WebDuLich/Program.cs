// =============================================================
//  Website "Nguyên Du" — Bài cuối kỳ môn Adobe Photoshop
//  ASP.NET Core Minimal API + giao diện HTML/CSS/JS trong wwwroot
//  Chạy: mở WebDuLich.sln bằng Visual Studio rồi bấm F5 (hoặc: dotnet run)
// =============================================================
using System.Collections.Concurrent;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using WebDuLich.Models;
using WebDuLich.Services;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<DataStore>();
builder.Services.ConfigureHttpJsonOptions(o =>
{
    o.SerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
    o.SerializerOptions.PropertyNameCaseInsensitive = true;
    o.SerializerOptions.Encoder = DataStore.JsonOpts.Encoder;
});
builder.WebHost.ConfigureKestrel(k => k.Limits.MaxRequestBodySize = 20_000_000);

var app = builder.Build();
var adminPassword = builder.Configuration["AdminPassword"] ?? "admin123";
var tokens = new ConcurrentDictionary<string, bool>();

app.UseDefaultFiles();
app.UseStaticFiles();

var api = app.MapGroup("/api");

// ---------- Thống kê ----------
api.MapPost("/visit", (DataStore s) => Results.Ok(new { visits = s.Write(db => ++db.Stats.Visits) }));

api.MapGet("/stats", (DataStore s) =>
{
    var db = s.Db;
    var ratings = db.Trips.SelectMany(t => t.Ratings).ToList();
    return Results.Ok(new
    {
        visits = db.Stats.Visits,
        countries = db.Trips.Count,
        likes = db.Trips.Sum(t => t.Likes),
        comments = db.Trips.Sum(t => t.Comments.Count),
        guestbook = db.Guestbook.Count,
        avgRating = ratings.Count > 0 ? Math.Round(ratings.Average(), 1) : 0,
        km = db.Trips.Sum(t => t.DistanceKm),
    });
});

// ---------- Chuyến đi ----------
api.MapGet("/trips", (DataStore s, string? q, string? region, string? sort) =>
{
    IEnumerable<Trip> list = s.Db.Trips;
    if (!string.IsNullOrWhiteSpace(q))
    {
        var k = q.ToLowerInvariant();
        list = list.Where(t => $"{t.Name} {t.Place} {t.Description} {string.Join(' ', t.Tags)}".ToLowerInvariant().Contains(k));
    }
    if (!string.IsNullOrEmpty(region) && region != "all") list = list.Where(t => t.Region == region);
    list = sort switch
    {
        "likes" => list.OrderByDescending(t => t.Likes),
        "rating" => list.OrderByDescending(t => t.Ratings.Count > 0 ? t.Ratings.Average() : 0),
        "date" => list.OrderBy(t => t.Date),
        _ => list,
    };
    return Results.Ok(list.Select(DataStore.Public));
});

api.MapGet("/trips/{id}", (DataStore s, string id) =>
    s.Find(id) is { } t ? Results.Ok(DataStore.Public(t)) : Results.NotFound(new { error = "Không tìm thấy chuyến đi" }));

api.MapPost("/trips/{id}/like", (DataStore s, string id, LikeRequest? body) =>
{
    var t = s.Find(id);
    if (t is null) return Results.NotFound(new { error = "Không tìm thấy" });
    var likes = s.Write(_ => t.Likes = Math.Max(0, t.Likes + (body?.Undo == true ? -1 : 1)));
    return Results.Ok(new { likes });
});

api.MapPost("/trips/{id}/rate", (DataStore s, string id, RateRequest body) =>
{
    var t = s.Find(id);
    if (t is null) return Results.NotFound(new { error = "Không tìm thấy" });
    if (body.Stars is < 1 or > 5) return Results.BadRequest(new { error = "Số sao từ 1 đến 5" });
    s.Write(_ => { t.Ratings.Add(body.Stars); return 0; });
    return Results.Ok(DataStore.Public(t));
});

api.MapGet("/trips/{id}/comments", (DataStore s, string id) =>
    s.Find(id) is { } t ? Results.Ok(Enumerable.Reverse(t.Comments)) : Results.NotFound(new { error = "Không tìm thấy" }));

api.MapPost("/trips/{id}/comments", (DataStore s, string id, CommentRequest body) =>
{
    var t = s.Find(id);
    if (t is null) return Results.NotFound(new { error = "Không tìm thấy" });
    var c = new Comment { Name = DataStore.Clean(body.Name, 40), Text = DataStore.Clean(body.Text, 400) };
    if (c.Name == "" || c.Text == "") return Results.BadRequest(new { error = "Nhập tên và nội dung bình luận" });
    s.Write(_ => { t.Comments.Add(c); return 0; });
    return Results.Created($"/api/trips/{id}/comments/{c.Id}", c);
});

// ---------- Sổ lưu bút ----------
api.MapGet("/guestbook", (DataStore s) => Results.Ok(Enumerable.Reverse(s.Db.Guestbook)));
api.MapPost("/guestbook", (DataStore s, GuestRequest body) =>
{
    var g = new GuestNote
    {
        Name = DataStore.Clean(body.Name, 40),
        Text = DataStore.Clean(body.Text, 300),
        Wish = DataStore.Clean(body.Wish, 60),
        Color = Regex.IsMatch(body.Color ?? "", "^#[0-9a-fA-F]{6}$") ? body.Color! : "#ffe08a",
    };
    if (g.Name == "" || g.Text == "") return Results.BadRequest(new { error = "Nhập tên và lời nhắn" });
    s.Write(db => { db.Guestbook.Add(g); return 0; });
    return Results.Created("/api/guestbook", g);
});

// ---------- Mini game ----------
api.MapGet("/leaderboard", (DataStore s) =>
    Results.Ok(s.Db.Leaderboard.OrderByDescending(x => x.Score).ThenBy(x => x.Time).Take(10)));
api.MapPost("/leaderboard", (DataStore s, ScoreRequest body) =>
{
    var e = new ScoreEntry { Name = DataStore.Clean(body.Name, 30), Score = Math.Clamp(body.Score, 0, 100), Time = Math.Max(0, body.Time) };
    if (e.Name == "") return Results.BadRequest(new { error = "Nhập tên" });
    s.Write(db => { db.Leaderboard.Add(e); return 0; });
    return Results.Created("/api/leaderboard", new { ok = true });
});

// ---------- Quản trị ----------
api.MapPost("/login", (LoginRequest body) =>
{
    if (body.Password != adminPassword) return Results.Json(new { error = "Sai mật khẩu" }, statusCode: 401);
    var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(24));
    tokens[token] = true;
    return Results.Ok(new { token });
});

var admin = api.MapGroup("").AddEndpointFilter(async (ctx, next) =>
{
    var token = ctx.HttpContext.Request.Headers.Authorization.ToString().Replace("Bearer ", "");
    return tokens.ContainsKey(token) ? await next(ctx) : Results.Json(new { error = "Cần đăng nhập quản trị" }, statusCode: 401);
});

static void ApplyFields(Trip t, JsonElement b)
{
    string? Str(string n) => b.TryGetProperty(n, out var v) ? (v.ValueKind == JsonValueKind.String ? v.GetString() : v.ToString()) : null;
    double? Num(string n) => Str(n) is { } x && double.TryParse(x, System.Globalization.NumberStyles.Any, System.Globalization.CultureInfo.InvariantCulture, out var d) ? d : null;
    List<string>? Lst(string n)
    {
        if (!b.TryGetProperty(n, out var v)) return null;
        var items = v.ValueKind == JsonValueKind.Array ? v.EnumerateArray().Select(x => x.ToString()) : (v.GetString() ?? "").Split(',');
        return items.Select(x => DataStore.Clean(x, 200)).Where(x => x != "").ToList();
    }
    if (Str("name") is { } name) t.Name = DataStore.Clean(name, 60);
    if (Str("place") is { } place) t.Place = DataStore.Clean(place, 120);
    if (Str("flag") is { } flag) t.Flag = DataStore.Clean(flag, 6).ToLowerInvariant();
    if (Str("region") is { } region) t.Region = DataStore.Clean(region, 20);
    if (Str("date") is { } date) t.Date = DataStore.Clean(date, 20);
    if (Str("color") is { } color) t.Color = DataStore.Clean(color, 10);
    if (Str("description") is { } desc) t.Description = DataStore.Clean(desc, 1000);
    if (Str("story") is { } story) t.Story = DataStore.Clean(story, 3000);
    if (Str("quote") is { } quote) t.Quote = DataStore.Clean(quote, 300);
    if (Str("imageBefore") is { } ib) t.ImageBefore = DataStore.Clean(ib, 300);
    if (Str("imageAfter") is { } ia) t.ImageAfter = DataStore.Clean(ia, 300);
    if (Str("psd") is { } psd) t.Psd = DataStore.Clean(psd, 200);
    if (Num("lat") is { } lat) t.Lat = lat;
    if (Num("lng") is { } lng) t.Lng = lng;
    if (Num("distanceKm") is { } km) t.DistanceKm = (int)km;
    if (Lst("tags") is { } tags) t.Tags = tags;
    if (Lst("techniques") is { } tech) t.Techniques = tech;
    if (Lst("gallery") is { } gal) t.Gallery = gal;
}

static string Slug(string s)
{
    var n = s.ToLowerInvariant().Replace("đ", "d").Normalize(NormalizationForm.FormD);
    var sb = new StringBuilder();
    foreach (var ch in n)
        if (System.Globalization.CharUnicodeInfo.GetUnicodeCategory(ch) != System.Globalization.UnicodeCategory.NonSpacingMark) sb.Append(ch);
    return Regex.Replace(sb.ToString(), "[^a-z0-9]+", "-").Trim('-');
}

admin.MapPost("/trips", (DataStore s, JsonElement body) =>
{
    var t = new Trip();
    ApplyFields(t, body);
    if (t.Name == "") return Results.BadRequest(new { error = "Thiếu tên quốc gia" });
    var id = Slug(t.Name);
    while (s.Find(id) is not null) id += "-1";
    t.Id = id;
    s.Write(db => { db.Trips.Add(t); return 0; });
    return Results.Created($"/api/trips/{id}", DataStore.Public(t));
});

admin.MapPut("/trips/{id}", (DataStore s, string id, JsonElement body) =>
{
    var t = s.Find(id);
    if (t is null) return Results.NotFound(new { error = "Không tìm thấy" });
    s.Write(_ => { ApplyFields(t, body); return 0; });
    return Results.Ok(DataStore.Public(t));
});

admin.MapDelete("/trips/{id}", (DataStore s, string id) =>
{
    var removed = s.Write(db => db.Trips.RemoveAll(t => t.Id == id));
    return removed > 0 ? Results.Ok(new { ok = true }) : Results.NotFound(new { error = "Không tìm thấy" });
});

admin.MapDelete("/trips/{id}/comments/{cid}", (DataStore s, string id, string cid) =>
{
    var t = s.Find(id);
    if (t is null) return Results.NotFound(new { error = "Không tìm thấy" });
    s.Write(_ => t.Comments.RemoveAll(c => c.Id == cid));
    return Results.Ok(new { ok = true });
});

admin.MapDelete("/guestbook/{gid}", (DataStore s, string gid) =>
{
    s.Write(db => db.Guestbook.RemoveAll(g => g.Id == gid));
    return Results.Ok(new { ok = true });
});

// Tải ảnh lên (base64) từ trang quản trị
admin.MapPost("/upload", (IWebHostEnvironment env, UploadRequest body) =>
{
    var m = Regex.Match(body.Data ?? "", "^data:image/(png|jpe?g|webp|gif);base64,(.+)$");
    if (!m.Success) return Results.BadRequest(new { error = "File ảnh không hợp lệ" });
    var ext = m.Groups[1].Value == "jpeg" ? "jpg" : m.Groups[1].Value;
    var file = $"upload-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}.{ext}";
    File.WriteAllBytes(Path.Combine(env.WebRootPath, "img", file), Convert.FromBase64String(m.Groups[2].Value));
    return Results.Ok(new { url = "img/" + file });
});

admin.MapPost("/reset", (DataStore s) => { s.Reset(); return Results.Ok(new { ok = true }); });

app.Lifetime.ApplicationStarted.Register(() =>
{
    Console.WriteLine("\n  ✈  Website: " + string.Join(", ", app.Urls));
    Console.WriteLine($"  🔐 Quản trị: /admin.html  (mật khẩu: {adminPassword})\n");
});

app.Run();
