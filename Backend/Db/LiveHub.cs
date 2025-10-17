using Microsoft.AspNetCore.SignalR;
using System.Threading.Tasks;

public class LiveHub : Hub
{
    // I client possono chiamare questo per iscriversi al proprio gruppo utente
    public Task JoinUser(string userId) =>
        Groups.AddToGroupAsync(Context.ConnectionId, $"user:{userId}");

    public Task LeaveUser(string userId) =>
        Groups.RemoveFromGroupAsync(Context.ConnectionId, $"user:{userId}");
}
