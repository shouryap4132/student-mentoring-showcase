import { repository } from "../lib/demo";

export default function DemoNotice() {
  return (
    <aside className="fixed bottom-4 right-4 z-40 max-w-[calc(100vw-2rem)] bg-white/95 backdrop-blur-md border border-stone-200 shadow-lg rounded-2xl px-5 py-3 font-satoshi text-sm text-stone-600">
      <span className="font-bold text-black">Demo.</span> Sample data, and nothing you do is saved.{" "}
      <a href={repository} className="font-bold text-black underline underline-offset-2 whitespace-nowrap">See the code</a>
    </aside>
  );
}
