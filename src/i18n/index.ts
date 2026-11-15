import { en } from "./en";

export { en as messages };

type WidenStrings<T> = {
  readonly [K in keyof T]: T[K] extends string
    ? string
    : T[K] extends object
      ? WidenStrings<T[K]>
      : never;
};

/** The English catalog defines the required shape for every locale. */
export type LocaleCatalog = WidenStrings<typeof en>;

type MessagePaths<T> = {
  [K in keyof T & string]: T[K] extends string
    ? K
    : T[K] extends object
      ? `${K}.${MessagePaths<T[K]>}`
      : never;
}[keyof T & string];

export type MessageKey = MessagePaths<LocaleCatalog>;
