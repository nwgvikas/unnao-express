"use client";

import { useEffect, useState } from "react";

export default function DescriptionEditor() {
  const [EditorComponent, setEditorComponent] = useState(null);
  const [EditorBuild, setEditorBuild] = useState(null);

  useEffect(() => {
    let mounted = true;

    Promise.all([
      import("@ckeditor/ckeditor5-react"),
      import("@ckeditor/ckeditor5-build-classic"),
    ]).then(([ckeditorReact, ckeditorClassic]) => {
      if (!mounted) return;
      setEditorComponent(() => ckeditorReact.CKEditor);
      setEditorBuild(() => ckeditorClassic.default);
    });

    return () => {
      mounted = false;
    };
  }, []);

  if (!EditorComponent || !EditorBuild) {
    return (
      <div className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-10 text-center text-sm text-slate-500">
        Loading editor...
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-slate-300 bg-white p-2">
      <EditorComponent editor={EditorBuild} data="" />
    </div>
  );
}
