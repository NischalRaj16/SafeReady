using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Threading;
using System.Windows.Forms;

internal static class SafeReadyLauncher
{
    private const string BuildVersion = "29";
    private static bool IsSafeReady(int port)
    {
        try
        {
            var request = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:" + port + "/");
            request.Timeout = 1200;
            request.ReadWriteTimeout = 1200;
            request.Proxy = null;
            request.KeepAlive = false;
            using (var response = (HttpWebResponse)request.GetResponse())
            using (var reader = new StreamReader(response.GetResponseStream()))
                return response.StatusCode == HttpStatusCode.OK && reader.ReadToEnd().Contains("app.mjs?v=" + BuildVersion);
        }
        catch { return false; }
    }

    private static int AvailablePort()
    {
        var listener = new TcpListener(IPAddress.Loopback, 0);
        listener.Start();
        int port = ((IPEndPoint)listener.LocalEndpoint).Port;
        listener.Stop();
        return port;
    }

    private static string NodePath()
    {
        string installed = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"nodejs\node.exe");
        return File.Exists(installed) ? installed : "node.exe";
    }

    [STAThread]
    private static void Main()
    {
        string directory = AppDomain.CurrentDomain.BaseDirectory;
        string server = Path.Combine(directory, "server.mjs");
        if (!File.Exists(server))
        {
            MessageBox.Show("Keep SafeReady.exe in the SafeReady project folder, beside server.mjs.", "SafeReady");
            return;
        }
        string programFiles = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
        string programFilesX86 = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86);
        string edge = Path.Combine(programFilesX86, @"Microsoft\Edge\Application\msedge.exe");
        string edge64 = Path.Combine(programFiles, @"Microsoft\Edge\Application\msedge.exe");
        string chrome = Path.Combine(programFiles, @"Google\Chrome\Application\chrome.exe");
        string chrome32 = Path.Combine(programFilesX86, @"Google\Chrome\Application\chrome.exe");
        string browser = File.Exists(edge) ? edge : File.Exists(edge64) ? edge64 : File.Exists(chrome) ? chrome : File.Exists(chrome32) ? chrome32 : null;
        if (browser == null)
        {
            MessageBox.Show("Install Microsoft Edge or Google Chrome to open SafeReady.", "SafeReady");
            return;
        }
        int port = 4173;
        if (Environment.GetEnvironmentVariable("SAFEREADY_FORCE_NEW_INSTANCE") == "1")
            port = AvailablePort();
        else if (!IsSafeReady(port))
        {
            port = AvailablePort();
            Process child = null;
            try
            {
                var start = new ProcessStartInfo(NodePath(), "\"" + server + "\"");
                start.WorkingDirectory = directory;
                start.UseShellExecute = false;
                start.CreateNoWindow = true;
                start.WindowStyle = ProcessWindowStyle.Hidden;
                start.EnvironmentVariables["PORT"] = port.ToString();
                child = Process.Start(start);
                var timer = Stopwatch.StartNew();
                while (timer.ElapsedMilliseconds < 12000 && !IsSafeReady(port))
                {
                    if (child == null || child.HasExited) break;
                    Thread.Sleep(250);
                }
            }
            catch (Exception error)
            {
                MessageBox.Show("SafeReady could not start its local service. Check Node.js 22 or later.\n\n" + error.Message, "SafeReady");
                return;
            }
        }
        if (!IsSafeReady(port))
        {
            MessageBox.Show("SafeReady's local service did not answer. In this folder, run 'node server.mjs' in a terminal to see the startup error.", "SafeReady");
            return;
        }
        try
        {
            Process.Start(new ProcessStartInfo(browser, "--app=http://127.0.0.1:" + port + "/?preview=v" + BuildVersion) { UseShellExecute = true });
        }
        catch (Exception error)
        {
            MessageBox.Show("The local service started, but the app window could not open. Visit http://127.0.0.1:" + port + "/ in Edge or Chrome.\n\n" + error.Message, "SafeReady");
        }
    }
}
