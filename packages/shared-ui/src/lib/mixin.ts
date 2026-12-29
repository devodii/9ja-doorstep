export type MixinProps<Mixin extends string, Props> = {
  [Key in keyof Props as `${Mixin}${Capitalize<Key & string>}`]?: Props[Key];
};

type SplitProps<Props, Mixins extends string[]> = {
  [Mixin in Mixins[number]]: {
    [MixinKey in keyof Props as MixinKey extends `${Mixin}${infer Key}` ? Uncapitalize<Key> : never]: Props[MixinKey];
  };
} & {
  rest: Omit<
    Props,
    {
      [Mixin in Mixins[number]]: keyof {
        [MixinKey in keyof Props as MixinKey extends `${Mixin}${string}` ? MixinKey : never]: never;
      };
    }[Mixins[number]]
  >;
};

export const splitProps = <Props extends object, Mixins extends string[]>(props: Props, ...mixins: Mixins) => {
  const result: Record<string, Record<string, unknown>> = Object.fromEntries(
    [...mixins, "rest"].map((mixin) => [mixin, {}])
  );

  for (const [key, value] of Object.entries(props)) {
    const mixin = mixins.find((m) => key.startsWith(m));
    if (mixin) result[mixin][key.charAt(mixin.length).toLowerCase() + key.slice(mixin.length + 1)] = value;
    else result.rest[key] = value;
  }

  return result as SplitProps<Props, Mixins>;
};
