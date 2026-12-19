
"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type CustomProductFrameProps = {
  title: string;
  srcDoc: string;
};

const HEIGHT_MESSAGE_TYPE = "DN_PRODUCT_FRAME_HEIGHT";

export default function CustomProductFrame({
  title,
  srcDoc,
}: CustomProductFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [frameHeight, setFrameHeight] = useState<number | null>(null);

  const responsiveSrcDoc = useMemo(() => {
    const heightStyles = `
<style id="dn-auto-height-styles">
html,
body {
  height: auto !important;
  min-height: 0 !important;
}
html,
body {
  overflow-x: hidden;
}
</style>`;

    const heightReporter = `
<script>
(function () {
  "use strict";

  var messageType = "${HEIGHT_MESSAGE_TYPE}";
  var lastHeight = 0;
  var scheduled = false;

  function reportHeight() {
    scheduled = false;

    try {
      var body = document.body;
      var root = document.documentElement;

      var height = Math.max(
        body ? body.scrollHeight : 0,
        body ? body.offsetHeight : 0,
        root ? root.scrollHeight : 0,
        root ? root.offsetHeight : 0
      );

      height = Math.ceil(height);

      if (!height || height === lastHeight) return;

      lastHeight = height;

      window.parent.postMessage({
        type: messageType,
        height: height
      }, "*");
    } catch (_) {}
  }

  function scheduleReport() {
    if (scheduled) return;

    scheduled = true;
    window.requestAnimationFrame(reportHeight);
  }

  function startObserving() {
    scheduleReport();

    if ("ResizeObserver" in window) {
      var resizeObserver = new ResizeObserver(scheduleReport);

      if (document.documentElement) {
        resizeObserver.observe(document.documentElement);
      }

      if (document.body) {
        resizeObserver.observe(document.body);
      }
    }

    if ("MutationObserver" in window && document.body) {
      var mutationObserver = new MutationObserver(scheduleReport);

      mutationObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        characterData: true
      });
    }

    document.addEventListener("load", scheduleReport, true);
    window.addEventListener("resize", scheduleReport);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(scheduleReport)
        .catch(function () {});
    }

    window.setTimeout(scheduleReport, 100);
    window.setTimeout(scheduleReport, 500);
    window.setTimeout(scheduleReport, 1200);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startObserving, {
      once: true
    });
  } else {
    startObserving();
  }
})();
</script>`;

    let documentHtml = srcDoc;

    if (/<\/head\s*>/i.test(documentHtml)) {
      documentHtml = documentHtml.replace(
        /<\/head\s*>/i,
        heightStyles + "</head>"
      );
    } else {
      documentHtml = heightStyles + documentHtml;
    }

    if (/<\/body\s*>/i.test(documentHtml)) {
      documentHtml = documentHtml.replace(
        /<\/body\s*>/i,
        heightReporter + "</body>"
      );
    } else {
      documentHtml += heightReporter;
    }

    return documentHtml;
  }, [srcDoc]);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      const frame = iframeRef.current;

      if (!frame || event.source !== frame.contentWindow) {
        return;
      }

      const data = event.data;

      if (
        !data ||
        typeof data !== "object" ||
        data.type !== HEIGHT_MESSAGE_TYPE ||
        typeof data.height !== "number" ||
        !Number.isFinite(data.height)
      ) {
        return;
      }

      const nextHeight = Math.ceil(data.height);

      if (nextHeight < 1 || nextHeight > 20000) {
        return;
      }

      setFrameHeight((currentHeight) =>
        currentHeight === nextHeight
          ? currentHeight
          : nextHeight
      );
    }

    window.addEventListener("message", handleMessage);

    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, []);

  return (
    <iframe
      ref={iframeRef}
      className="custom-product-frame"
      title={title}
      srcDoc={responsiveSrcDoc}
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
      loading="eager"
      style={{
        display: "block",
        width: "100%",
        height: frameHeight
          ? `${frameHeight}px`
          : "100dvh",
        minHeight: frameHeight
          ? undefined
          : "100dvh",
        margin: 0,
        padding: 0,
        border: 0,
        borderRadius: 0,
        background: "#ffffff",
      }}
    />
  );
}
