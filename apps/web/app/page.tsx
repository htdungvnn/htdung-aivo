import { AivoMark } from "@aivo/theme";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 text-on-surface">
      <section className="flex max-w-lg flex-col items-center gap-6 text-center">
        <AivoMark size={64} />
        <h1 className="text-3xl font-bold tracking-tight">AIVO</h1>
        <p className="text-sm text-on-surface-variant">
          Nền tảng AI cho thể hình, dinh dưỡng và sức khỏe.
        </p>
        <a
          className="flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-semibold text-surface-container-lowest transition-opacity hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background"
          href="/login"
        >
          Đăng nhập
        </a>
      </section>
    </main>
  );
}
