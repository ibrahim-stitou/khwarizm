import type { StructureModule } from "./types";

declare const opaque: unique symbol;
/** A structure state whose concrete type is only known to its own module. */
export type OpaqueState = { readonly [opaque]: true };
export type AnyStructure = StructureModule<OpaqueState>;

/**
 * Registers a structure while keeping its state type private. State only ever
 * flows from `create()`/`run()` back into the *same* module, so erasing it at the
 * registry boundary is sound and lets the UI stay fully typed without `any`.
 */
export function defineStructure<S>(module: StructureModule<S>): AnyStructure {
  return module as unknown as AnyStructure;
}
