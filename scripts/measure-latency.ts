import "dotenv/config";

const baseUrl = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
const paths = (process.env.LATENCY_PATHS ?? "/,/product-list,/catalog").split(",");
const iterations = Number.parseInt(process.env.LATENCY_ITERATIONS ?? "20", 10);
const warmups = Number.parseInt(process.env.LATENCY_WARMUPS ?? "3", 10);

if (!Number.isInteger(iterations) || iterations < 1) {
  throw new Error("LATENCY_ITERATIONS must be a positive integer.");
}

function percentile(values: number[], fraction: number) {
  const sorted = [...values].sort((left, right) => left - right);
  const index = Math.min(sorted.length - 1, Math.ceil(sorted.length * fraction) - 1);
  return sorted[index];
}

async function measure(path: string) {
  for (let index = 0; index < warmups; index += 1) {
    await fetch(`${baseUrl}${path}`);
  }

  const durations: number[] = [];
  let failures = 0;
  for (let index = 0; index < iterations; index += 1) {
    const startedAt = performance.now();
    try {
      const response = await fetch(`${baseUrl}${path}`);
      await response.arrayBuffer();
      if (!response.ok) failures += 1;
    } catch {
      failures += 1;
    }
    durations.push(performance.now() - startedAt);
  }

  const average =
    durations.reduce((total, duration) => total + duration, 0) / durations.length;
  console.log(
    `${path}: avg=${average.toFixed(1)}ms p50=${percentile(durations, 0.50).toFixed(1)}ms p95=${percentile(durations, 0.95).toFixed(1)}ms failures=${failures}/${iterations}`,
  );
}

async function main() {
  console.log(`Latency benchmark: ${baseUrl} (${warmups} warmups, ${iterations} samples)`);
  for (const path of paths) {
    await measure(path.trim());
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
