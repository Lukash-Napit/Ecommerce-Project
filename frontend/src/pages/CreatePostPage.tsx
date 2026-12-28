import { useState } from "react";
import { ArrowLeft, ImagePlus, LockKeyhole, Send } from "lucide-react";
import { Link } from "react-router-dom";

const tiers = ["Everyone", "Basic", "Pro", "Premium"];

export default function CreatePostPage() {
  const [access, setAccess] = useState("Pro");
  const [published, setPublished] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  if (published) return <main className="post-editor"><section className="post-editor__success"><div className="post-editor__success-mark">✓</div><span className="creator-dashboard__eyebrow">CREATOR STUDIO</span><h1>Post Published</h1><p>Your post is now available to {access} members.</p><div className="post-editor__success-actions"><Link className="creator-dashboard__primary" to="/creator/alexcreates">View Post <Send size={15} /></Link><Link className="post-editor__back" to="/creator-dashboard">Back to dashboard</Link></div></section></main>;

  return <main className="post-editor"><Link to="/creator-dashboard" className="post-editor__back"><ArrowLeft size={16} /> Back to dashboard</Link><div className="post-editor__heading"><span className="creator-dashboard__eyebrow">CREATOR STUDIO / POSTS</span><h1>Create a post</h1><p>Share something new with your community.</p></div><div className="post-editor__layout"><section className="post-editor__form"><label className="post-editor__label" htmlFor="post-title">Title</label><input id="post-title" className="post-editor__input" placeholder="Give your post a title" value={title} onChange={(event) => setTitle(event.target.value)} /><label className="post-editor__label" htmlFor="post-content">Content</label><textarea id="post-content" className="post-editor__textarea" placeholder="Write a note for your members…" value={content} onChange={(event) => setContent(event.target.value)} /><label className="post-editor__label">Media</label><button type="button" className="post-editor__upload"><ImagePlus size={22} /><strong>Add an image or video</strong><span>Choose a file to attach to your post</span></button></section><aside className="post-editor__access"><div className="post-editor__access-title"><LockKeyhole size={18} /><div><strong>Who can see this?</strong><span>Choose an access level for your post.</span></div></div><div className="post-editor__tiers">{tiers.map((tier) => <button type="button" key={tier} onClick={() => setAccess(tier)} className={access === tier ? "is-selected" : ""}><span className="post-editor__radio" />{tier}{tier === "Pro" && <small>POPULAR</small>}</button>)}</div><div className="post-editor__access-note">This post will be visible to <strong>{access === "Everyone" ? "everyone" : `${access} members and above`}</strong>.</div></aside></div><div className="post-editor__actions"><span>Draft saves automatically</span><button type="button" className="creator-dashboard__primary" onClick={() => setPublished(true)}>Publish post <Send size={15} /></button></div></main>;
}
