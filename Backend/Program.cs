using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.WebHost.ConfigureKestrel(o =>
{
    o.ListenAnyIP(5104);              // HTTP su tutte le interfacce
    // o.Listen(IPAddress.Any, 5104); // equivalente
    // o.ListenAnyIP(5105, lo => lo.UseHttps()); // opzionale HTTPS
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Controllers + JSON
builder.Services.AddControllers();

// SignalR
builder.Services.AddSignalR();

builder.Services.AddCors(opts =>
{
    opts.AddPolicy("AllowAll", p => p
        .AllowAnyHeader()
        .AllowAnyMethod()
        .AllowAnyOrigin());
});

var cs = builder.Configuration.GetConnectionString("DefaultConnection");
builder.Services.AddDbContext<AppDb>(options =>
     options.UseNpgsql(cs));

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDb>();
    try { db.Database.EnsureCreated(); } catch { }
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("AllowAll");
app.UseHttpsRedirection();

// Endpoints
app.MapControllers();
app.MapHub<LiveHub>("/live");

app.Run();
