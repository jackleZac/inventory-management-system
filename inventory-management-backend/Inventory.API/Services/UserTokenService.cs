using System.Security.Cryptography;
using System.Text;
using Inventory.API.Data;
using Inventory.API.Models;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;

namespace Inventory.API.Services;

public class UserTokenService
{
    private readonly ApplicationDbContext _db;
    private readonly IConfiguration _config;

    public UserTokenService(ApplicationDbContext db, IConfiguration config)
    {
        _db = db;
        _config = config;
    }

    public static string Hash(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    // Returns the raw token (only ever emailed, never stored) and retires
    // any earlier unused token of the same kind.
    public async Task<string> IssueAsync(Guid userId, string purpose, TimeSpan lifetime)
    {
        var now = DateTimeOffset.UtcNow;

        var earlier = await _db.UserTokens
            .Where(t => t.UserId == userId && t.Purpose == purpose && t.UsedAt == null)
            .ToListAsync();
        foreach (var t in earlier) t.UsedAt = now;

        var raw = WebEncoders.Base64UrlEncode(RandomNumberGenerator.GetBytes(32));

        _db.UserTokens.Add(new UserToken
        {
            UserId = userId,
            Purpose = purpose,
            TokenHash = Hash(raw),
            ExpiresAt = now.Add(lifetime)
        });

        await _db.SaveChangesAsync();
        return raw;
    }

    public string Link(string path, string token) =>
        $"{(_config["App:InventoryUrl"] ?? "http://localhost:5173").TrimEnd('/')}{path}?token={Uri.EscapeDataString(token)}";
}