# Chat Batch

Chat Batch is a Firefox extension by BlaxDev for finding, selecting, and deleting AI conversations in bulk. It supports ChatGPT, Claude, Gemini, Grok, Grok on X, and DeepSeek.

The source is published here so you can inspect what the extension does, what permissions it requests, and how the XPI is built.

## How it works

1. Open a supported site where you’re signed in and click the floating trash icon.
2. Search by chat title and select individual chats or all results in the current category. Where supported, the scan also checks projects, notebooks, and pinned chats.
3. Review your selection and confirm deletion. The panel shows the progress and the result.

Reopening the panel reuses the chat list in that tab. Use **Refresh** to scan again. The interface is available in nine languages, and you can change your language in **Settings**.

**Deletion is permanent.** Start with disposable chats when testing.

## Screenshots

The four screenshots show the workflow in Gemini using disposable chats.

### 1. Open Chat Batch

![The floating trash button at the bottom right of the Gemini library](images/1.PNG)

### 2. Select conversations

![Chat Batch showing two of three test chats selected](images/2.PNG)

### 3. Review and confirm

![The confirmation panel listing the two conversations selected for deletion](images/3.PNG)

### 4. Check the result

![The completion panel reporting that both selected chats were deleted](images/4.PNG)

## Privacy and permissions

Chat Batch reads chat titles and identifiers from supported sites in the browser and uses each site's own controls for the deletions you confirm. It uses the session already open in the browser and saves your language preference locally.

The extension does not use analytics or send chat information to BlaxDev. It may open temporary background tabs to scan ChatGPT and Claude projects or Gemini notebooks. The requested site permissions are listed in [manifest.json](manifest.json).

## Build and test

With Python 3 installed, run this from the repository root:

```sh
python build-xpi.py
```

The script packages the readable source files into `gestor-de-chats-por-lotes.xpi`. For local testing in Firefox, open `about:debugging#/runtime/this-firefox`, select **Load Temporary Add-on**, and choose `manifest.json` or the generated XPI.

The [automated browser tests](tests/verify-zen.cjs) use simulated pages and a fresh profile. They require Node.js 24, Zen, and geckodriver. Set `ZEN_BINARY` or `GECKODRIVER` if your installation uses a different path.

```sh
node tests/verify-zen.cjs gestor-de-chats-por-lotes.xpi
```

## Copyright

The source is available for inspection. BlaxDev reserves all rights. See [LICENSE](LICENSE) for details about redistribution and GitHub forks.

## Support

Report reproducible bugs through [GitHub Issues](https://github.com/BlaxDEV/Chat-Batch/issues). Include the affected site, browser, and extension version. Remove private chat titles from any screenshots you share.

If Chat Batch saved you some time, you can [buy me a coffee on Ko-fi](https://ko-fi.com/blaxdev).
