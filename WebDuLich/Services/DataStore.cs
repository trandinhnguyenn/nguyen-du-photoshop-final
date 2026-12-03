using System.Text.Encodings.Web;
using System.Text.Json;
using System.Text.Unicode;
using WebDuLich.Models;

namespace WebDuLich.Services;

// Lưu / đọc dữ liệu từ file JSON (thay cho cơ sở dữ liệu)
public class DataStore
{
    private readonly string _dbFile;
    private readonly string _seedFile;
    private readonly object _lock = new();
    public Database Db { get; private set; }

    public static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        PropertyNameCaseInsensitive = true,
        WriteIndented = true,
        Encoder = JavaScriptEncoder.Create(UnicodeRanges.All),
    };

    public DataStore(IWebHostEnvironment env)
    {
        _dbFile = Path.Combine(env.ContentRootPath, "Data", "db.json");
        _seedFile = Path.Combine(env.ContentRootPath, "Data", "seed.json");
        Db = Load();
    }

    private Database Load()
    {
        if (!File.Exists(_dbFile)) File.Copy(_seedFile, _dbFile);
        return JsonSerializer.Deserialize<Database>(File.ReadAllText(_dbFile), JsonOpts) ?? new Database();
    }

    // Mọi thay đổi dữ liệu đều đi qua hàm này để tránh 2 request ghi cùng lúc
    public T Write<T>(Func<Database, T> change)
    {
        lock (_lock)
        {
            var result = change(Db);
            File.WriteAllText(_dbFile, JsonSerializer.Serialize(Db, JsonOpts));
            return result;
        }
    }

    public void Reset()
    {
        lock (_lock)
        {
            File.Copy(_seedFile, _dbFile, true);
            Db = Load();
        }
    }

    public Trip? Find(string id) => Db.Trips.FirstOrDefault(t => t.Id == id);

    // Dữ liệu chuyến đi trả về cho trình duyệt (ẩn danh sách điểm, chỉ gửi điểm trung bình)
    public static object Public(Trip t) => new
    {
        t.Id, t.Name, t.Place, t.Flag, t.Region, t.Date, t.Lat, t.Lng, t.DistanceKm, t.Color,
        t.Description, t.Story, t.Quote, t.Tags, t.ImageBefore, t.ImageAfter, t.Gallery, t.Psd, t.Techniques,
        t.Likes, t.Comments,
        Rating = t.Ratings.Count > 0 ? Math.Round(t.Ratings.Average(), 1) : 0,
        RatingCount = t.Ratings.Count,
        CommentCount = t.Comments.Count,
    };

    // Làm sạch chuỗi người dùng nhập
    public static string Clean(string? s, int max = 500)
    {
        var v = (s ?? "").Replace("<", "").Replace(">", "").Trim();
        return v.Length > max ? v[..max] : v;
    }
}
