import { ArrowUpRight, BarChart3, CircleDollarSign, FileText, LayoutDashboard, LockKeyhole, Settings, Users, Wallet } from "lucide-react";
import { Link } from "react-router-dom";

const navItems = [
  { label: "Overview", icon: LayoutDashboard, active: true },
  { label: "Posts", icon: FileText },
  { label: "Memberships", icon: LockKeyhole },
  { label: "Subscribers", icon: Users },
  { label: "Earnings", icon: CircleDollarSign },
  { label: "Analytics", icon: BarChart3 },
  { label: "Payouts", icon: Wallet },
  { label: "Settings", icon: Settings },
];

const posts = [
  { title: "Finding the light: my latest study", age: "2d ago", access: "Pro & Premium", likes: 120, comments: 24 },
  { title: "A little look inside my sketchbook", age: "5d ago", access: "Basic+", likes: 98, comments: 12 },
  { title: "Building a softer color palette", age: "1w ago", access: "Premium", likes: 140, comments: 30 },
];

export default function CreatorDashboard() {
  return (
    <main className="creator-dashboard">
      <div className="creator-dashboard__top"><span className="creator-dashboard__eyebrow">CRAFTFUND / CREATOR STUDIO</span><h1>Creator Dashboard</h1></div>
      <div className="creator-dashboard__frame">
        <aside className="creator-dashboard__sidebar" aria-label="Creator navigation">
          <div className="creator-dashboard__identity"><div className="creator-dashboard__avatar">AM</div><div><strong>Alex Morgan</strong><span>@alexcreates</span></div></div>
          <nav>{navItems.map(({ label, icon: Icon, active }) => <a key={label} className={active ? "is-active" : ""} href={label === "Posts" ? "#recent-posts" : "#overview"}><Icon size={17} strokeWidth={1.8} /><span>{label}</span></a>)}</nav>
          <div className="creator-dashboard__sidebar-note"><span className="creator-dashboard__status-dot" /> Your creator page is live</div>
        </aside>

        <section className="creator-dashboard__content" id="overview">
          <div className="creator-dashboard__page-heading"><div><span className="creator-dashboard__eyebrow">YOUR SPACE</span><h2>Overview</h2></div><Link className="creator-dashboard__primary" to="/creator-post/new">Create New Post <ArrowUpRight size={16} /></Link></div>
          <div className="creator-dashboard__stats">
            <article><span>Total Subscribers</span><strong>1,245</strong><small><b>+8.2%</b> this month</small></article>
            <article><span>Monthly Earnings</span><strong>NPR 52,340</strong><small><b>+12.4%</b> this month</small></article>
            <article><span>Active Members</span><strong>1,102</strong><small>Across all tiers</small></article>
            <article><span>Posts</span><strong>48</strong><small>3 published this week</small></article>
          </div>

          <div className="creator-dashboard__section-head" id="recent-posts"><div><span className="creator-dashboard__eyebrow">WHAT YOU’VE SHARED</span><h2>Recent Posts</h2></div><a href="#recent-posts">View all <ArrowUpRight size={15} /></a></div>
          <div className="creator-dashboard__table-wrap"><table className="creator-dashboard__table"><thead><tr><th>Post</th><th>Access</th><th>Likes</th><th>Comments</th><th>Status</th></tr></thead><tbody>{posts.map((post) => <tr key={post.title}><td><div className="creator-dashboard__post"><div className="creator-dashboard__thumb"><span /></div><div><strong>{post.title}</strong><small>{post.age}</small></div></div></td><td><span className="creator-dashboard__access"><LockKeyhole size={13} />{post.access}</span></td><td>{post.likes}</td><td>{post.comments}</td><td><span className="creator-dashboard__published"><span />Published</span></td></tr>)}</tbody></table></div>
          <div className="creator-dashboard__footer"><span>Last updated just now</span><Link to="/creator/alexcreates">Preview creator page <ArrowUpRight size={14} /></Link></div>
        </section>
      </div>
    </main>
  );
}
