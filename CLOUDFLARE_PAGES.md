# Cloudflare Pages

## Build

- Build command: `npm run build`
- Build output directory: `dist`
- Functions directory: `functions`

The build copies the static site to `dist/` and excludes local `Videos/`, `backup/`, PHP, scripts, and Git files. Videos should be served from R2.

## Videos in R2

Upload the MP4 files from `Videos/` to an R2 bucket and expose them through a public R2 URL or custom domain.

Then edit `index.html`:

```html
<script>
window.SMART_JRC_R2_VIDEO_BASE='https://media.jrcsmartfinancial.com/Videos';
</script>
```

The page keeps local `Videos/...` paths as fallback for local preview. When `SMART_JRC_R2_VIDEO_BASE` is set, the hero rewrites each video source to:

```text
https://media.jrcsmartfinancial.com/Videos/nombre-del-video.mp4
```

## Formulario

The lead form now posts to `/api/lead`, implemented by `functions/api/lead.js`.

Configure one of these options in Cloudflare Pages environment variables:

- `LEAD_WEBHOOK_URL`: sends the lead JSON to a webhook.
- `RESEND_API_KEY`: sends an email through Resend.

Optional email variables when using Resend:

- `LEAD_TO_EMAIL`: destination email. Defaults to `jrcampos.s@gmail.com`.
- `LEAD_FROM_EMAIL`: verified sender. Defaults to `Smart JRC <no-reply@jrcsmartfinancial.com>`.
