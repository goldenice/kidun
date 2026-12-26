type Child = Node | string | null | undefined | false;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K, props: Partial<HTMLElementTagNameMap[K]> & { data?: Record<string, string> } = {}, ...children: Child[]
): HTMLElementTagNameMap[K] {
  const { data, ...rest } = props;
  const node = Object.assign(document.createElement(tag), rest);
  if (data) Object.assign(node.dataset, data);
  node.append(...children.filter((c): c is Node | string => Boolean(c) || c === ''));
  return node;
}
