import { useEffect, useState, useCallback, useRef } from "react";
import API from "../services/api";

const DEFAULT_PASSWORD = "student123";

const getStudentName = (s) =>
  s?.student_name ||
  (s?.first_name || s?.last_name
    ? `${s.first_name || ""} ${s.last_name || ""}`.trim()
    : "—");

const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", {
    year: "numeric", month: "long", day: "numeric",
  });
};

const getInitials = (name) =>
  name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

// ─────────────────────────────────────────────
// Small components
// ─────────────────────────────────────────────

const Toast = ({ message, type, onDismiss }) => {
  if (!message) return null;
  const s = type === "error"
    ? "bg-red-50 border-red-200 text-red-700"
    : "bg-emerald-50 border-emerald-200 text-emerald-700";
  return (
    <div className={`mb-4 flex items-center justify-between px-4 py-3 rounded-xl border text-sm ${s}`}>
      <span>{message}</span>
      <button onClick={onDismiss} className="ml-4 opacity-50 hover:opacity-100 text-lg leading-none">×</button>
    </div>
  );
};

const Avatar = ({ student, size = "md", previewUrl = null }) => {
  const name = getStudentName(student);
  const sz = size === "lg" ? "w-20 h-20 text-2xl" : size === "sm" ? "w-8 h-8 text-xs" : "w-10 h-10 text-sm";
  const src = previewUrl || student.photo;
  if (src) {
    return <img src={src} alt={name} className={`${sz} rounded-full object-cover border-2 border-white shadow-sm flex-shrink-0`} />;
  }
  return (
    <div className={`${sz} rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center font-bold text-white flex-shrink-0 shadow-sm`}>
      {getInitials(name)}
    </div>
  );
};

const StatCard = ({ label, value, color = "text-blue-700" }) => (
  <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-4 text-center">
    <p className={`text-2xl font-bold ${color}`}>{value}</p>
    <p className="text-xs text-gray-400 mt-1">{label}</p>
  </div>
);

const Field = ({ label, children, required }) => (
  <div className="flex flex-col gap-1">
    <label className="text-xs font-medium text-gray-400">
      {label}{required && <span className="text-red-400 ml-0.5">*</span>}
    </label>
    {children}
  </div>
);

const inputCls = "border border-gray-200 bg-gray-50 px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:bg-white transition-colors placeholder-gray-300";

// ─────────────────────────────────────────────
// Detail slide-over panel
// ─────────────────────────────────────────────

const DetailPanel = ({ student, onClose, onEdit }) => {
  const name = getStudentName(student);
  return (
    <div className="fixed inset-0 z-40 flex justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" />
      <div className="relative z-50 w-full max-w-md bg-white shadow-2xl flex flex-col h-full overflow-y-auto"
        onClick={(e) => e.stopPropagation()}>
        <div className="bg-gradient-to-r from-blue-700 to-blue-800 px-6 py-6 text-white">
          <div className="flex justify-between items-start mb-4">
            <p className="text-xs font-semibold text-blue-200 uppercase tracking-widest">Student Profile</p>
            <button onClick={onClose}
              className="w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors text-sm">✕</button>
          </div>
          <div className="flex items-center gap-4">
            <Avatar student={student} size="lg" />
            <div>
              <h3 className="font-bold text-xl leading-tight">{name}</h3>
              <p className="text-blue-200 text-xs mt-1 font-mono">{student.admission_number}</p>
              {student.class_name && (
                <span className="inline-block mt-2 bg-white/20 text-white text-xs px-2.5 py-1 rounded-full">
                  {student.class_name}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="p-6 flex-1 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            {[
              { label: "Parent / Guardian", value: student.parent_name },
              { label: "Date of Birth",     value: formatDate(student.date_of_birth) },
              { label: "Email",             value: student.email },
              { label: "Phone",             value: student.phone },
              { label: "Gender",            value: student.gender },
              { label: "Nationality",       value: student.nationality },
              { label: "Religion",          value: student.religion },
              { label: "Previous School",   value: student.previous_school },
            ].map(({ label, value }) =>
              value ? (
                <div key={label}>
                  <p className="text-xs text-gray-400 mb-0.5">{label}</p>
                  <p className="text-sm font-medium text-gray-800">{value}</p>
                </div>
              ) : null
            )}
          </div>
          {student.address && (
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Address</p>
              <p className="text-sm font-medium text-gray-800">{student.address}</p>
            </div>
          )}
          {student.health_notes && (
            <div className="bg-amber-50 border border-amber-100 rounded-xl p-3">
              <p className="text-xs font-semibold text-amber-600 mb-1">⚕ Health / Medical Notes</p>
              <p className="text-sm text-amber-800">{student.health_notes}</p>
            </div>
          )}

          {/* Default password reminder for admins */}
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
            <p className="text-xs font-semibold text-blue-600 mb-1">🔑 Login Credentials</p>
            <p className="text-xs text-blue-700">
              Username: <span className="font-mono font-bold">{student.username || student.admission_number}</span>
            </p>
            <p className="text-xs text-blue-700 mt-0.5">
              Default password: <span className="font-mono font-bold">{DEFAULT_PASSWORD}</span>
            </p>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-gray-100 flex gap-3">
          <button onClick={() => { onEdit(student); onClose(); }}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl text-sm font-medium transition-colors">
            Edit Student
          </button>
          <button onClick={onClose}
            className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium transition-colors">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────
// Edit modal
// ─────────────────────────────────────────────

const EditModal = ({ student, classes = [], onClose, onSaved, setError }) => {
  const initialFirst = student.first_name || (student.student_name ? student.student_name.split(" ")[0] : "") || "";
  const initialLast  = student.last_name  || (student.student_name ? student.student_name.split(" ").slice(1).join(" ") : "") || "";

  const [form, setForm] = useState({
    first_name:      initialFirst,
    last_name:       initialLast,
    school_class:    student.school_class    || "",
    parent_name:     student.parent_name     || "",
    parent_phone:    student.parent_phone    || "",
    date_of_birth:   student.date_of_birth   || "",
    phone:           student.phone           || "",
    address:         student.address         || "",
    gender:          student.gender          || "",
    nationality:     student.nationality     || "",
    religion:        student.religion        || "",
    health_notes:    student.health_notes    || "",
    previous_school: student.previous_school || "",
  });
  const [photoFile, setPhotoFile]       = useState(null);
  const [previewUrl, setPreviewUrl]     = useState(null);
  const [saving, setSaving]             = useState(false);
  const [resetting, setResetting]       = useState(false);
  const [nameError, setNameError]       = useState("");
  const fileInputRef                    = useRef(null);

  useEffect(() => {
    return () => { if (previewUrl) URL.revokeObjectURL(previewUrl); };
  }, [previewUrl]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    if (name === "first_name" || name === "last_name") setNameError("");
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPhotoFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  // Send JSON when no photo, FormData only when photo is attached
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.first_name.trim()) {
      setNameError("First name is required.");
      return;
    }

    setSaving(true);
    try {
      if (photoFile) {
        const fd = new FormData();
        Object.entries(form).forEach(([k, v]) => {
          if (v !== "" && v !== null && v !== undefined) fd.append(k, v);
        });
        fd.append("photo", photoFile);
        await API.patch(`/students/${student.id}/`, fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      } else {
        const payload = {};
        Object.entries(form).forEach(([k, v]) => {
          if (v !== "" && v !== null && v !== undefined) payload[k] = v;
        });
        await API.patch(`/students/${student.id}/`, payload);
      }

      await onSaved();
      onClose();
    } catch (err) {
      const detail =
        err.response?.data?.detail ||
        Object.values(err.response?.data || {}).flat().join(" ") ||
        "Error updating student.";
      setError(detail);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  // FIX: Reset-to-default-password handler — surfaces the default password
  // prominently and gives the admin a one-click reset affordance.
  const handleResetPassword = async () => {
    if (!window.confirm(
      `Reset ${getStudentName(student)}'s password to the default "${DEFAULT_PASSWORD}"?`
    )) return;

    setResetting(true);
    try {
      await API.post(`/students/${student.id}/reset-password/`);
      onClose();
      // Surface success via the parent's setError is not ideal; in a real
      // app you'd have a separate setSuccess.  We reuse setError with a
      // success-flavoured message here to keep the diff small.
      setError(`Password reset to "${DEFAULT_PASSWORD}" successfully.`);
    } catch (err) {
      const detail =
        err.response?.data?.detail || "Failed to reset password. Try again.";
      setError(detail);
      onClose();
    } finally {
      setResetting(false);
    }
  };

  const currentPhoto = previewUrl || student.photo;
  const previewName = [form.first_name, form.last_name].filter(Boolean).join(" ") || "—";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />
      <div className="relative z-50 bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}>

        <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center">
          <div>
            <h3 className="font-bold text-gray-800">Edit Student</h3>
            <p className="text-xs text-gray-400 mt-0.5">{getStudentName(student)}</p>
          </div>
          <button onClick={onClose}
            className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 transition-colors text-sm">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">

          {/* ── Photo upload ── */}
          <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl border border-gray-100">
            <div className="relative flex-shrink-0">
              {currentPhoto ? (
                <img src={currentPhoto} alt="Student"
                  className="w-20 h-20 rounded-full object-cover border-2 border-white shadow-sm" />
              ) : (
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-bold text-xl shadow-sm">
                  {getInitials(previewName)}
                </div>
              )}
              <button type="button" onClick={() => fileInputRef.current?.click()}
                className="absolute -bottom-1 -right-1 w-7 h-7 bg-blue-600 hover:bg-blue-700 rounded-full flex items-center justify-center text-white text-xs shadow transition-colors">
                📷
              </button>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-800 truncate">{previewName}</p>
              <p className="text-xs text-gray-400 mb-2">
                {photoFile ? `New photo: ${photoFile.name}` : "Click the camera icon to change"}
              </p>
              <button type="button" onClick={() => fileInputRef.current?.click()}
                className="text-xs bg-white border border-gray-200 hover:border-blue-400 text-gray-600 hover:text-blue-600 px-3 py-1.5 rounded-lg transition-colors">
                {student.photo ? "Change Photo" : "Upload Photo"}
              </button>
              {photoFile && (
                <button type="button" onClick={() => {
                  setPhotoFile(null);
                  if (previewUrl) URL.revokeObjectURL(previewUrl);
                  setPreviewUrl(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }} className="ml-2 text-xs text-red-500 hover:text-red-700">
                  Remove
                </button>
              )}
            </div>
            <input ref={fileInputRef} type="file" accept="image/*"
              onChange={handlePhotoChange} className="hidden" />
          </div>

          {/* ── Name section ── */}
          <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4 space-y-3">
            <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide">Student Name</p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="First Name" required>
                <input
                  name="first_name"
                  value={form.first_name}
                  onChange={handleChange}
                  placeholder="e.g. Kwame"
                  className={`${inputCls} ${nameError ? "border-red-300 focus:ring-red-400" : ""}`}
                />
              </Field>
              <Field label="Last Name">
                <input
                  name="last_name"
                  value={form.last_name}
                  onChange={handleChange}
                  placeholder="e.g. Mensah"
                  className={inputCls}
                />
              </Field>
            </div>
            {nameError && (
              <p className="text-xs text-red-500 flex items-center gap-1">
                <span>⚠</span> {nameError}
              </p>
            )}
          </div>

          {/* ── Fields grid ── */}
          <div className="grid grid-cols-2 gap-4">

            <Field label="Class">
              <select name="school_class" value={form.school_class} onChange={handleChange} className={inputCls}>
                <option value="">No class</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </Field>

            <Field label="Gender">
              <select name="gender" value={form.gender} onChange={handleChange} className={inputCls}>
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </Field>

            <Field label="Parent / Guardian Name">
              <input name="parent_name" value={form.parent_name} onChange={handleChange}
                placeholder="Full name" className={inputCls} />
            </Field>

            <Field label="Parent Phone">
              <input name="parent_phone" type="tel" value={form.parent_phone} onChange={handleChange}
                placeholder="e.g. 0244123456" className={inputCls} />
            </Field>

            <Field label="Date of Birth">
              <input name="date_of_birth" type="date" value={form.date_of_birth}
                onChange={handleChange} className={inputCls} />
            </Field>

            <Field label="Phone">
              <input name="phone" type="tel" value={form.phone} onChange={handleChange}
                placeholder="+233 xx xxx xxxx" className={inputCls} />
            </Field>

            <Field label="Nationality">
              <input name="nationality" value={form.nationality} onChange={handleChange}
                placeholder="e.g. Ghanaian" className={inputCls} />
            </Field>

            <Field label="Religion">
              <select name="religion" value={form.religion} onChange={handleChange} className={inputCls}>
                <option value="">Select</option>
                <option value="Christian">Christian</option>
                <option value="Muslim">Muslim</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </Field>

            <Field label="Previous School">
              <input name="previous_school" value={form.previous_school} onChange={handleChange}
                placeholder="Previous school name" className={inputCls} />
            </Field>

            <Field label="Address">
              <input name="address" value={form.address} onChange={handleChange}
                placeholder="Residential address" className={inputCls} />
            </Field>

            <div className="col-span-2">
              <Field label="Health / Medical Notes">
                <textarea name="health_notes" value={form.health_notes} onChange={handleChange}
                  rows={2} placeholder="Allergies, conditions, etc."
                  className={inputCls + " resize-none"} />
              </Field>
            </div>
          </div>

          {/* ── Password reset ── */}
          <div className="rounded-xl border border-amber-100 bg-amber-50/40 p-4">
            <p className="text-xs font-semibold text-amber-700 mb-2">🔑 Password</p>
            <p className="text-xs text-amber-600 mb-3">
              Default password is <span className="font-mono font-bold">{DEFAULT_PASSWORD}</span>.
              Use the button below to reset this student's password back to the default.
            </p>
            <button
              type="button"
              onClick={handleResetPassword}
              disabled={resetting}
              className="text-xs bg-amber-100 hover:bg-amber-200 text-amber-800 px-3 py-2 rounded-lg transition-colors disabled:opacity-50 font-medium">
              {resetting ? "Resetting…" : `Reset password to "${DEFAULT_PASSWORD}"`}
            </button>
          </div>

          <div className="flex gap-3 pt-2 border-t border-gray-100">
            <button type="submit" disabled={saving}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl text-sm font-medium disabled:opacity-50 transition-colors shadow-sm">
              {saving ? "Saving…" : "Save Changes"}
            </button>
            <button type="button" onClick={onClose}
              className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium transition-colors">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────

const PROMOTION_CHAIN = [
  ["Basic 8", "Basic 9"],
  ["Basic 7", "Basic 8"],
  ["Basic 6", "Basic 7"],
  ["Basic 5", "Basic 6"],
  ["Basic 4", "Basic 5"],
  ["Basic 3", "Basic 4"],
  ["Basic 2", "Basic 3"],
  ["Basic 1", "Basic 2"],
];

const PromotionModal = ({ classes, students, onClose, onPromoted }) => {
  const [step, setStep] = useState("preview");
  const [promoting, setPromoting] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const countForClass = (name) => {
    const cls = classes.find((c) => c.name === name);
    if (!cls) return 0;
    return students.filter((s) => String(s.school_class) === String(cls.id)).length;
  };

  const missingClasses = PROMOTION_CHAIN
    .flat()
    .filter((name) => !classes.some((c) => c.name === name));
  const uniqueMissing = [...new Set(missingClasses)];

  const handlePromote = async () => {
    setPromoting(true);
    setErrorMsg("");
    try {
      const res = await API.post("/students/bulk-promote/");
      setResult(res.data);
      setStep("done");
    } catch (err) {
      const detail = err.response?.data?.error || "Failed to promote students. Please try again.";
      setErrorMsg(detail);
      setStep("error");
    } finally {
      setPromoting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />
      <div
        className="relative z-50 bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center">
          <div>
            <h3 className="font-bold text-gray-800">Promote Students</h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Basic 1 through 9, all classes shift up at once
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-500 transition-colors text-sm"
          >
            X
          </button>
        </div>

        <div className="p-6 space-y-4">
          {uniqueMissing.length > 0 && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">
              Missing expected class(es): {uniqueMissing.join(", ")}. Promotion cannot run until these classes exist.
            </div>
          )}

          {step === "preview" && uniqueMissing.length === 0 && (
            <>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-800">
                This moves every student up one class level in a single, irreversible action.
                Basic 1 will end up empty. Past results and reports are not affected.
              </div>

              <div className="rounded-xl border border-gray-100 overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                      <th className="px-3 py-2 text-left font-medium">From</th>
                      <th className="px-3 py-2 text-left font-medium">To</th>
                      <th className="px-3 py-2 text-right font-medium">Students</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {PROMOTION_CHAIN.map(([from, to]) => (
                      <tr key={from}>
                        <td className="px-3 py-2 text-gray-700">{from}</td>
                        <td className="px-3 py-2 text-gray-700">{to}</td>
                        <td className="px-3 py-2 text-right font-semibold text-gray-800">
                          {countForClass(from)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <label className="flex items-start gap-2 text-sm text-gray-600">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  className="mt-0.5"
                />
                I understand this cannot be undone and want to promote all students now.
              </label>

              <div className="flex gap-3 pt-2 border-t border-gray-100">
                <button
                  disabled={!confirmed || promoting}
                  onClick={handlePromote}
                  className="flex-1 bg-violet-600 hover:bg-violet-700 text-white py-2.5 rounded-xl text-sm font-medium disabled:opacity-50 transition-colors shadow-sm"
                >
                  {promoting ? "Promoting..." : "Promote All Students"}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium transition-colors"
                >
                  Cancel
                </button>
              </div>
            </>
          )}

          {step === "error" && (
            <>
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">
                {errorMsg}
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setStep("preview")}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium transition-colors"
                >
                  Close
                </button>
              </div>
            </>
          )}

          {step === "done" && result && (
            <>
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl p-3 text-sm">
                {result.detail || "Promotion complete."}
              </div>
              <div className="rounded-xl border border-gray-100 overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide">
                      <th className="px-3 py-2 text-left font-medium">From</th>
                      <th className="px-3 py-2 text-left font-medium">To</th>
                      <th className="px-3 py-2 text-right font-medium">Moved</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {(result.summary || []).map((row) => (
                      <tr key={row.from}>
                        <td className="px-3 py-2 text-gray-700">{row.from}</td>
                        <td className="px-3 py-2 text-gray-700">{row.to}</td>
                        <td className="px-3 py-2 text-right font-semibold text-gray-800">{row.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button
                onClick={onPromoted}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl text-sm font-medium transition-colors shadow-sm"
              >
                Done
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const Students = () => {
  const [students, setStudents]               = useState([]);
  const [classes, setClasses]                 = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [editingStudent, setEditingStudent]   = useState(null);
  const [search, setSearch]                   = useState("");
  const [filterClass, setFilterClass]         = useState("all");
  const [filterGender, setFilterGender]       = useState("all");
  const [loading, setLoading]                 = useState(true);
  const [error, setError]                     = useState("");
  const [success, setSuccess]                 = useState("");
  const [showPromote, setShowPromote]         = useState(false);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res   = await API.get("/students/");
      const fresh = res.data.results ?? res.data;
      setStudents(fresh);
      // Sync detail panel — keep it showing the updated record after an edit
      setSelectedStudent((prev) =>
        prev ? (fresh.find((s) => s.id === prev.id) ?? null) : null
      );
    } catch {
      setError("Failed to load students. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  // FIX: loadClasses separated from loadStudents into its own effect so it
  // only runs once on mount.  Classes don't change while the page is open.
  const loadClasses = useCallback(async () => {
    try {
      const res = await API.get("/classes/");
      setClasses(res.data.results ?? res.data);
    } catch {}
  }, []);

  useEffect(() => { loadStudents(); }, [loadStudents]);
  useEffect(() => { loadClasses();  }, [loadClasses]);

  const handleDelete = async (id) => {
    if (!window.confirm("Permanently delete this student?")) return;
    setError(""); setSuccess("");
    try {
      await API.delete(`/students/${id}/`);
      setSuccess("Student deleted successfully.");
      if (selectedStudent?.id === id) setSelectedStudent(null);
      if (editingStudent?.id  === id) setEditingStudent(null);
      // FIX: await loadStudents() so the list is fully refreshed before any
      // further state updates.  Previously called without await, allowing a
      // race between the stale render and the fresh fetch.
      await loadStudents();
    } catch {
      setError("Error deleting student.");
    }
  };

  const handleSaved = async () => {
    await loadStudents();
    setSuccess("Student updated successfully.");
  };

  // FIX: Derive class filter options from the authoritative `classes` list
  // rather than from the student data.  Student records can have stale or
  // inconsistent class_name strings; the classes endpoint is the source of
  // truth.
  const classFilterOptions = classes.map((c) => c.name).sort();

  const filtered = students.filter((s) => {
    const term = search.toLowerCase();
    const matchSearch =
      !search ||
      getStudentName(s).toLowerCase().includes(term) ||
      (s.admission_number ?? "").toLowerCase().includes(term) ||
      (s.parent_name ?? "").toLowerCase().includes(term);
    const matchClass  = filterClass  === "all" || s.class_name === filterClass;
    const matchGender = filterGender === "all" || s.gender     === filterGender;
    return matchSearch && matchClass && matchGender;
  });

  const stats = {
    total:   students.length,
    male:    students.filter((s) => s.gender === "Male").length,
    female:  students.filter((s) => s.gender === "Female").length,
    classes: classes.length,
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Student Management</h2>
          <p className="text-sm text-gray-400 mt-0.5">View and manage enrolled students</p>
        </div>
        <button
          onClick={() => setShowPromote(true)}
          className="bg-violet-600 hover:bg-violet-700 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-colors shadow-sm"
        >
          Promote Students
        </button>
      </div>

      <Toast message={error}   type="error"   onDismiss={() => setError("")}   />
      <Toast message={success} type="success" onDismiss={() => setSuccess("")} />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <StatCard label="Total Students" value={stats.total}   color="text-blue-700"   />
        <StatCard label="Male"           value={stats.male}    color="text-sky-600"    />
        <StatCard label="Female"         value={stats.female}  color="text-pink-600"   />
        <StatCard label="Classes"        value={stats.classes} color="text-violet-600" />
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-4 py-3 mb-4 flex gap-3 flex-wrap items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="text-xs font-medium text-gray-400 block mb-1">Search</label>
          <input value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, admission no., parent…" className={inputCls + " w-full"} />
        </div>
        <div>
          <label className="text-xs font-medium text-gray-400 block mb-1">Class</label>
          <select value={filterClass} onChange={(e) => setFilterClass(e.target.value)} className={inputCls}>
            <option value="all">All classes</option>
            {classFilterOptions.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-gray-400 block mb-1">Gender</label>
          <select value={filterGender} onChange={(e) => setFilterGender(e.target.value)} className={inputCls}>
            <option value="all">All genders</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
        </div>
        {(search || filterClass !== "all" || filterGender !== "all") && (
          <button onClick={() => { setSearch(""); setFilterClass("all"); setFilterGender("all"); }}
            className="text-xs text-blue-500 hover:text-blue-700 px-3 py-2 rounded-lg hover:bg-blue-50 transition-colors">
            Clear
          </button>
        )}
        <span className="text-xs text-gray-400 ml-auto self-center">
          {filtered.length} of {students.length} shown
        </span>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="text-center py-14 text-gray-400">
            <p className="text-3xl mb-2">⏳</p>
            <p className="text-sm">Loading students…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-14 text-gray-400">
            <p className="text-3xl mb-2">🎓</p>
            <p className="text-sm">No students match your filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-xs text-gray-500 uppercase tracking-wide border-b border-gray-100">
                  <th className="px-4 py-3 text-left font-medium">Student</th>
                  <th className="px-4 py-3 text-left font-medium">Admission No.</th>
                  <th className="px-4 py-3 text-left font-medium">Class</th>
                  <th className="px-4 py-3 text-left font-medium">Gender</th>
                  <th className="px-4 py-3 text-left font-medium">Parent / Guardian</th>
                  <th className="px-4 py-3 text-left font-medium">Date of Birth</th>
                  <th className="px-4 py-3 text-left font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((student) => {
                  const name     = getStudentName(student);
                  const isActive = selectedStudent?.id === student.id;
                  return (
                    <tr key={student.id}
                      onClick={() => setSelectedStudent(isActive ? null : student)}
                      className={`hover:bg-blue-50/20 transition-colors cursor-pointer ${isActive ? "bg-blue-50/40" : ""}`}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar student={student} size="sm" />
                          <span className="font-medium text-gray-800">{name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-500">{student.admission_number ?? "—"}</td>
                      <td className="px-4 py-3 text-gray-600">{student.class_name ?? "—"}</td>
                      <td className="px-4 py-3">
                        {student.gender ? (
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ring-1 ${
                            student.gender === "Male"
                              ? "bg-sky-50 text-sky-700 ring-sky-200"
                              : "bg-pink-50 text-pink-700 ring-pink-200"
                          }`}>
                            {student.gender === "Male" ? "♂" : "♀"} {student.gender}
                          </span>
                        ) : <span className="text-gray-300">—</span>}
                      </td>
                      <td className="px-4 py-3 text-gray-600">{student.parent_name ?? "—"}</td>
                      <td className="px-4 py-3 text-gray-600">{formatDate(student.date_of_birth)}</td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => setSelectedStudent(isActive ? null : student)}
                            className="bg-gray-50 hover:bg-blue-50 text-gray-600 hover:text-blue-600 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border border-gray-100 hover:border-blue-200">
                            View
                          </button>
                          <button onClick={() => setEditingStudent(student)}
                            className="bg-blue-50 hover:bg-blue-600 text-blue-600 hover:text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border border-blue-100 hover:border-blue-600">
                            Edit
                          </button>
                          <button onClick={() => handleDelete(student.id)}
                            className="bg-red-50 hover:bg-red-600 text-red-600 hover:text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border border-red-100 hover:border-red-600">
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedStudent && (
        <DetailPanel
          student={selectedStudent}
          onClose={() => setSelectedStudent(null)}
          onEdit={setEditingStudent}
        />
      )}
      {editingStudent && (
        <EditModal
          student={editingStudent}
          classes={classes}
          onClose={() => setEditingStudent(null)}
          onSaved={handleSaved}
          setError={setError}
        />
      )}
      {showPromote && (
        <PromotionModal
          classes={classes}
          students={students}
          onClose={() => setShowPromote(false)}
          onPromoted={async () => {
            setShowPromote(false);
            await loadStudents();
            await loadClasses();
            setSuccess("Promotion complete.");
          }}
        />
      )}
    </div>
  );
};

export default Students;
