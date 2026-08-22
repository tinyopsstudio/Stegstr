import { afterEach, describe, expect, it, vi } from "vitest";
import { decodeStegoFromRGBA, encodeStegoIntoRGBA } from "../stego-web";

describe("steganography logging privacy", () => {
  afterEach(() => vi.restoreAllMocks());

  it("never writes embedded payload content to the console", () => {
    const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const width = 256;
    const height = 256;
    const pixels = new Uint8ClampedArray(width * height * 4);
    for (let offset = 0; offset < pixels.length; offset += 4) {
      pixels[offset] = (offset / 4) % 251;
      pixels[offset + 1] = (offset / 8) % 241;
      pixels[offset + 2] = (offset / 16) % 239;
      pixels[offset + 3] = 255;
    }
    const secret = "PRIVATE_PAYLOAD_TOKEN";
    const payload = new TextEncoder().encode(secret);
    const encoded = encodeStegoIntoRGBA(pixels, width, height, payload);
    const decoded = decodeStegoFromRGBA(encoded.data, encoded.width, encoded.height);

    expect(new TextDecoder().decode(decoded || new Uint8Array())).toBe(secret);
    const output = consoleSpy.mock.calls.flat().map(String).join(" ");
    expect(output).not.toContain(secret);
    expect(output).not.toContain(Array.from(payload.slice(0, 16)).join(","));
  });
});
