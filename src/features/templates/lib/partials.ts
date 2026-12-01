import type { Partial } from "../api/types";

/** A layout is a partial that renders the caller's block with `{{> @partial-block}}`. */
export function isLayout(partial: Pick<Partial, "content">): boolean {
  return /\{\{~?>\s*@partial-block/.test(partial.content);
}

export const PARTIAL_KEY_PATTERN =
  /^(?!(?:__proto__|constructor|prototype)$)[A-Za-z0-9_][A-Za-z0-9_./-]{0,99}$/;

export const STARTER_PARTIAL = `<p style="font-size: 12px; color: #666;">
  {{workspace.name}} · <a href="{{unsubscribeUrl}}">Unsubscribe</a>
</p>`;

export const STARTER_LAYOUT = `<!doctype html>
<html>
  <body style="margin: 0; background: #f4f4f5; font-family: system-ui, sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td align="center" style="padding: 24px;">
          <table role="presentation" width="600" style="max-width: 600px; background: #ffffff; border-radius: 8px;">
            <tr>
              <td style="padding: 32px; line-height: 1.5; color: #111;">
                {{> @partial-block}}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

/** How a template uses a partial or a layout, for the "how to use" hint. */
export function usageSnippet(partial: Pick<Partial, "key" | "content">): string {
  return isLayout(partial)
    ? `{{#> ${partial.key}}}\n  <p>Your content</p>\n{{/${partial.key}}}`
    : `{{> ${partial.key}}}`;
}
