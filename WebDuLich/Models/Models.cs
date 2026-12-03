namespace WebDuLich.Models;

// Toàn bộ dữ liệu website, lưu trong Data/db.json
public class Database
{
    public Stats Stats { get; set; } = new();
    public List<Trip> Trips { get; set; } = new();
    public List<GuestNote> Guestbook { get; set; } = new();
    public List<ScoreEntry> Leaderboard { get; set; } = new();
}

public class Stats
{
    public int Visits { get; set; }
}

// Một chuyến đi (một quốc gia)
public class Trip
{
    public string Id { get; set; } = "";
    public string Name { get; set; } = "";
    public string Place { get; set; } = "";
    public string Flag { get; set; } = "";          // mã quốc gia 2 chữ: jp, fr...
    public string Region { get; set; } = "asia";
    public string Date { get; set; } = "";
    public double Lat { get; set; }
    public double Lng { get; set; }
    public int DistanceKm { get; set; }
    public string Color { get; set; } = "#ff7a45";
    public string Description { get; set; } = "";
    public string Story { get; set; } = "";
    public string Quote { get; set; } = "";
    public List<string> Tags { get; set; } = new();
    public string ImageBefore { get; set; } = "";   // ảnh phong cảnh gốc
    public string ImageAfter { get; set; } = "";    // ảnh đã ghép bằng Photoshop
    public List<string> Gallery { get; set; } = new();
    public string Psd { get; set; } = "";
    public List<string> Techniques { get; set; } = new();
    public int Likes { get; set; }
    public List<int> Ratings { get; set; } = new();
    public List<Comment> Comments { get; set; } = new();
}

public class Comment
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string Name { get; set; } = "";
    public string Text { get; set; } = "";
    public DateTime At { get; set; } = DateTime.UtcNow;
}

public class GuestNote
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string Name { get; set; } = "";
    public string Text { get; set; } = "";
    public string Color { get; set; } = "#ffe08a";
    public string Wish { get; set; } = "";
    public DateTime At { get; set; } = DateTime.UtcNow;
}

public class ScoreEntry
{
    public string Name { get; set; } = "";
    public int Score { get; set; }
    public int Time { get; set; }
    public DateTime At { get; set; } = DateTime.UtcNow;
}

// Dữ liệu gửi lên từ trình duyệt
public record LikeRequest(bool Undo);
public record RateRequest(int Stars);
public record CommentRequest(string? Name, string? Text);
public record GuestRequest(string? Name, string? Text, string? Color, string? Wish);
public record ScoreRequest(string? Name, int Score, int Time);
public record LoginRequest(string? Password);
public record UploadRequest(string? Data);
