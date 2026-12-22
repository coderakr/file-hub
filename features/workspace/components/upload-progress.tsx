import { CheckCircle2, FileText, LoaderCircle, X } from "lucide-react";

import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function UploadProgress() {
  const { jobs, setJobs } = useWorkspaceContext();
  return (
    <>
      {" "}
      {jobs.length > 0 && (
        <div className="upload-panel">
          <div className="upload-panel-heading">
            <strong>
              {jobs.some((j) => j.status === "uploading")
                ? "Uploading your files"
                : jobs.some((j) => j.status === "error")
                  ? "Uploads need attention"
                  : "All settled in"}{" "}
              <span>
                {jobs.filter((j) => j.status === "done").length}/{jobs.length}
              </span>
            </strong>
            {!jobs.some((j) => j.status === "uploading") && (
              <button
                className="icon-button"
                aria-label="Close upload progress"
                onClick={() => setJobs([])}
              >
                <X size={16} />
              </button>
            )}
          </div>
          {jobs.map((job, i) => (
            <div className="upload-job" key={i}>
              <span className="file-icon green">
                <FileText size={19} />
              </span>
              <div>
                <strong>{job.name}</strong>
                {job.status === "error" ? (
                  <small className="error-text">{job.error}</small>
                ) : (
                  <>
                    <span className="upload-progress">
                      <i style={{ width: `${job.progress}%` }} />
                    </span>
                    <small>
                      {job.status === "done"
                        ? "Safely stored"
                        : `${job.progress}% uploaded`}
                    </small>
                  </>
                )}
              </div>
              {job.status === "done" ? (
                <CheckCircle2 size={18} className="green-text" />
              ) : job.status === "error" ? (
                <X size={18} />
              ) : (
                <LoaderCircle size={17} className="spin" />
              )}
            </div>
          ))}
        </div>
      )}{" "}
    </>
  );
}
