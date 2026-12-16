namespace Inventory.API.Models;

public static class Roles
{
    public const string Owner = "Owner";
    public const string Admin = "Admin";
    public const string Staff = "Staff";

    public static bool IsValid(string? role) =>
        role is Owner or Admin or Staff;

    // Can a user with `caller` role manage (create/deactivate) a user with `target` role?
    public static bool CanManage(string caller, string target) => caller switch
    {
        Owner => target != Owner,
        Admin => target == Staff,
        _ => false
    };
}