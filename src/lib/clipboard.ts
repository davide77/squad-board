/** Puts text on the clipboard, with the old textarea route where the API is missing. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.className = "sr-only";
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

/**
 * Puts a picture on the clipboard, with a line of text beside it when given: a chat takes the picture, a
 * notes app the text. Falls back to the picture alone where a browser takes only one kind. False when
 * neither goes.
 */
export async function copyPicture(picture: Blob, text = ""): Promise<boolean> {
  if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) return false;
  try {
    const items: Record<string, Blob> = { [picture.type]: picture };
    if (text) items["text/plain"] = new Blob([text], { type: "text/plain" });
    await navigator.clipboard.write([new ClipboardItem(items)]);
    return true;
  } catch {
    try {
      await navigator.clipboard.write([new ClipboardItem({ [picture.type]: picture })]);
      return true;
    } catch {
      return false;
    }
  }
}
