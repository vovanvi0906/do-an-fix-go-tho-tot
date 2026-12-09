// Fail before touching Docker/ADB if another worktree already owns a dev port.
const net = require('node:net');
const { spawnSync } = require('node:child_process');
const args = process.argv.slice(2);
const ports = args.length ? [...new Set(args.map(Number))] : [3000, 8000, 5173, 8081, 8082];
(async () => {
  if (ports.some(port => !Number.isInteger(port) || port < 1 || port > 65535)) {
    throw new Error('Cổng phải là số nguyên từ 1 đến 65535.');
  }
  const busy = [];
  for (const port of ports) {
    await new Promise(resolve => {
      const server = net.createServer();
      server.once('error', error => {
        busy.push(port);
        console.error(`Cổng ${port} đang bận/không bind được (${error.code}).`);
        const result = spawnSync('ss', ['-ltnp', `sport = :${port}`], { encoding: 'utf8' });
        if (result.stdout) console.error(result.stdout.trimEnd());
        resolve();
      });
      server.listen(port, '0.0.0.0', () => server.close(resolve));
    });
  }
  if (busy.length) {
    throw new Error(`Chưa khởi động: cổng ${busy.join(', ')} không khả dụng. Xem PID bằng ss -ltnp và thư mục bằng readlink /proc/<PID>/cwd. Nếu đang dùng stack hiện tại, chạy riêng build-run/run-customer-app.sh hoặc build-run/run-worker-app.sh. Nếu cần khởi động lại, dừng stack cũ bằng Ctrl+C tại terminal đã chạy nó rồi thử lại.`);
  }
  console.log(`USB ports available: ${ports.join(', ')}; worktree=${process.cwd()}`);
})().catch(error => { console.error(error.message); process.exitCode = 1; });
