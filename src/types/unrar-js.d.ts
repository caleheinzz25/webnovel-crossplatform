declare module "unrar-js" {
  export function unrarSync(file: string | ArrayBuffer, options?: any): any[];
  export function unrar(
    file: string | ArrayBuffer,
    outputDir: string,
    options?: any,
    callback?: (err: any, files: any[]) => void
  ): void;
}

declare module "unrar-js/lib/Unrar" {
  export default function unrar(buffer: ArrayBuffer): any[];
}
