import * as tf from "@tensorflow/tfjs";
import * as mobilenet from "@tensorflow-models/mobilenet";
import { GREEN, YELLOW, type ResolvedPrediction } from "./bins";

/**
 * ImageNet class indices (ILSVRC 2012) for our demo objects.
 * We ignore MobileNet's top-1 guess (e.g. "bolete") and only compare these.
 */
const BANANA_INDICES = [954]; // banana
const BOTTLE_INDICES = [
  440, // beer bottle
  737, // pop bottle, soda bottle
  898, // water bottle
  907, // wine bottle
];

export type BinModel = {
  /** Always returns banana or bottle — forced 2-way choice for the demo. */
  predictDemoItem: (
    image: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement,
  ) => Promise<ResolvedPrediction>;
  dispose: () => void;
};

function sumAt(probs: Float32Array | Int32Array | Uint8Array, indices: number[]) {
  let total = 0;
  for (const i of indices) total += Number(probs[i] ?? 0);
  return total;
}

/** Pretrained ImageNet MobileNet — no custom training required. */
export async function loadBinModel(): Promise<BinModel> {
  const model = await mobilenet.load({ version: 2, alpha: 1 });

  return {
    async predictDemoItem(image) {
      const { bananaScore, bottleScore } = tf.tidy(() => {
        const logits = model.infer(image, false) as tf.Tensor;
        // Softmax over all 1000 ImageNet classes, then read our class groups
        const probs = tf.softmax(logits.reshape([1000]));
        const data = probs.dataSync();
        return {
          bananaScore: sumAt(data, BANANA_INDICES),
          bottleScore: sumAt(data, BOTTLE_INDICES),
        };
      });

      const total = bananaScore + bottleScore;
      const pickBanana = bananaScore >= bottleScore;
      const winner = pickBanana ? bananaScore : bottleScore;
      // Confidence relative to the other demo class (not vs all of ImageNet)
      const confidence = total > 0 ? winner / total : 0.5;

      return {
        label: pickBanana ? GREEN.displayName : YELLOW.displayName,
        confidence,
        bin: pickBanana ? GREEN : YELLOW,
      };
    },
    dispose() {
      const maybe = model as { dispose?: () => void };
      maybe.dispose?.();
    },
  };
}
