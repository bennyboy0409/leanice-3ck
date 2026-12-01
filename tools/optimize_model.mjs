import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { meshopt } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";

const source = process.argv[2];
if (!source) throw new Error("Pass the path to leanice-raw.glb");

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.encoder": MeshoptEncoder,
  "meshopt.decoder": MeshoptDecoder,
});
const document = await io.read(source);
await document.transform(meshopt({ encoder: MeshoptEncoder, level: "medium" }));
await io.write(new URL("../public/model/leanice-studio.glb", import.meta.url).pathname, document);
