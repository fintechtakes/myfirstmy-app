"use client";

import { useState, FormEvent, ChangeEvent } from "react";
import { supabase } from "@/lib/supabaseClient";

export default function RequestPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleFilesChange = (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList) {
      setFiles([]);
      return;
    }
    setFiles(Array.from(fileList));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);

    try {
      // 1) Upload files to Supabase Storage
      const uploadedUrls: string[] = [];

      for (const file of files) {
        const filePath = `requests/${Date.now()}-${file.name}`;

        const { error: uploadError } = await supabase.storage
          .from("attachments")
          .upload(filePath, file);

        if (uploadError) {
          console.error(uploadError);
          throw new Error("Error uploading one of the images");
        }

        const {
          data: { publicUrl },
        } = supabase.storage.from("attachments").getPublicUrl(filePath);

        uploadedUrls.push(publicUrl);
      }

      // 2) Insert row into "requests" table
      const { error: insertError } = await supabase.from("requests").insert({
        customer_name: name,
        customer_email: email,
        description,
        image_urls: uploadedUrls,
      });

      if (insertError) {
        console.error(insertError);
        throw new Error("Error saving your request");
      }

      // 3) Reset form
      setName("");
      setEmail("");
      setDescription("");
      setFiles([]);
      const fileInput = document.getElementById(
        "files-input"
      ) as HTMLInputElement | null;
      if (fileInput) fileInput.value = "";

      setMessage("✅ Your request has been sent. We’ll contact you soon.");
    } catch (err) {
      console.error(err);
      setMessage("❌ Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main style={{ padding: "2rem", maxWidth: 640, margin: "0 auto" }}>
      <h1>Describe your electrical issue</h1>
      <p style={{ marginTop: "0.5rem", marginBottom: "1.5rem" }}>
        Tell us what&apos;s going on and upload pictures. We&apos;ll review
        your case and connect you with an electrician.
      </p>

      <form
        onSubmit={handleSubmit}
        style={{ display: "grid", gap: "1rem" }}
        noValidate
      >
        <div>
          <label style={{ fontWeight: 500 }}>
            Name
            <br />
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              required
              style={{ width: "100%", padding: "0.4rem", marginTop: "0.25rem" }}
            />
          </label>
        </div>

        <div>
          <label style={{ fontWeight: 500 }}>
            Email
            <br />
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              style={{ width: "100%", padding: "0.4rem", marginTop: "0.25rem" }}
            />
          </label>
        </div>

        <div>
          <label style={{ fontWeight: 500 }}>
            Describe the problem
            <br />
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              rows={4}
              required
              style={{
                width: "100%",
                padding: "0.4rem",
                marginTop: "0.25rem",
              }}
            />
          </label>
        </div>

        <div>
          <label style={{ fontWeight: 500 }}>
            Photos (optional)
            <br />
            <input
              id="files-input"
              type="file"
              multiple
              accept="image/*"
              onChange={handleFilesChange}
              style={{ marginTop: "0.25rem" }}
            />
          </label>
          <p style={{ fontSize: "0.8rem", color: "#555" }}>
            You can upload multiple images.
          </p>
        </div>

        <button
          type="submit"
          disabled={submitting}
          style={{
            padding: "0.5rem 1rem",
            cursor: submitting ? "default" : "pointer",
            fontWeight: 500,
          }}
        >
          {submitting ? "Sending..." : "Send request"}
        </button>
      </form>

      {message && (
        <p style={{ marginTop: "1rem", fontWeight: 500 }}>{message}</p>
      )}
    </main>
  );
}
