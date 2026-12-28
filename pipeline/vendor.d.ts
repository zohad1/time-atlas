declare module 'mapshaper' {
  const mapshaper: {
    applyCommands(
      commands: string,
      files: Record<string, string>,
    ): Promise<Record<string, Uint8Array | string>>;
  };
  export default mapshaper;
}

declare module 'polylabel' {
  export default function polylabel(polygon: [number, number][][], precision?: number): number[];
}
