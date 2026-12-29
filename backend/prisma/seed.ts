import "dotenv/config";
import bcrypt from "bcryptjs";
import { connectDb, db } from "../src/prisma/db";

async function main() {
  await connectDb();

  const settings = await db.orm.public.PlatformSettings.where({
    id: "global",
  }).first();
  if (!settings) {
    await db.orm.public.PlatformSettings.create({
      id: "global",
      platformFeePercent: 5,
      currency: "NPR",
      payoutSchedule: "Weekly",
      supportEmail: "support@craftfund.com",
      maintenanceMode: false,
    });
  }

  const adminHash = await bcrypt.hash("admin123", 10);
  let admin = await db.orm.public.User.where({
    email: "admin@craftfund.com",
  }).first();
  if (!admin) {
    admin = await db.orm.public.User.create({
      name: "Platform Admin",
      email: "admin@craftfund.com",
      username: "platformadmin",
      passwordHash: adminHash,
      role: "ADMIN",
    });
  }

  const supporterHash = await bcrypt.hash("supporter123", 10);
  let supporter = await db.orm.public.User.where({
    email: "supporter@craftfund.com",
  }).first();
  if (!supporter) {
    supporter = await db.orm.public.User.create({
      name: "Maya Rai",
      email: "supporter@craftfund.com",
      username: "mayasupports",
      passwordHash: supporterHash,
      role: "SUPPORTER",
      avatarUrl:
        "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200",
    });
  }

  const categoryNames = [
    "Design",
    "Music",
    "Tech",
    "Writing",
    "Fitness",
    "Education",
    "Art",
    "Photography",
    "Fashion",
  ];

  for (const name of categoryNames) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const existing = await db.orm.public.Category.where({ name }).first();
    if (!existing) {
      await db.orm.public.Category.create({
        name,
        slug,
        description: `${name} creators and memberships.`,
        active: true,
      });
    }
  }

  const creatorHash = await bcrypt.hash("creator123", 10);

  const creators = [
    {
      name: "Aarav Creates",
      username: "aaravcreates",
      email: "aarav@craftfund.com",
      category: "Design",
      bio: "Designer and builder sharing practical tutorials and creative experiments.",
      location: "Kathmandu",
      website: "aaravcreates.com",
      avatarUrl:
        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200",
      tiers: [
        { name: "Basic", price: 299, benefits: ["Member posts", "Community access", "Early updates"] },
        { name: "Pro", price: 599, benefits: ["Everything in Basic", "Exclusive videos", "Behind the scenes", "Downloadable files"] },
        { name: "Premium", price: 999, benefits: ["Everything in Pro", "1:1 chat access", "Personalized content", "Priority support"] },
      ],
    },
    {
      name: "Maya Music",
      username: "mayamusic",
      email: "maya@craftfund.com",
      category: "Music",
      bio: "Musician sharing original songs and production stems.",
      location: "Pokhara",
      website: "mayamusic.com",
      avatarUrl:
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200",
      tiers: [
        { name: "Basic", price: 199, benefits: ["Monthly demo", "Community access"] },
        { name: "Pro", price: 299, benefits: ["Everything in Basic", "Full stems", "Live Q&A"] },
        { name: "Premium", price: 599, benefits: ["Everything in Pro", "1:1 feedback", "Custom shoutout"] },
      ],
    },
    {
      name: "Rohan Tech",
      username: "rohantech",
      email: "rohan@craftfund.com",
      category: "Tech",
      bio: "Software engineer sharing architecture notes and coding walkthroughs.",
      location: "Lalitpur",
      website: "rohantech.dev",
      avatarUrl:
        "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200",
      tiers: [
        { name: "Basic", price: 299, benefits: ["Weekly dev logs", "Community access"] },
        { name: "Pro", price: 499, benefits: ["Everything in Basic", "Code templates", "System design files"] },
        { name: "Premium", price: 899, benefits: ["Everything in Pro", "1:1 code review", "Priority support"] },
      ],
    },
    {
      name: "Sita Writes",
      username: "sitawrites",
      email: "sita@craftfund.com",
      category: "Writing",
      bio: "Essayist and fiction writer sharing drafts and writing workshops.",
      location: "Bhaktapur",
      website: "sitawrites.com",
      avatarUrl:
        "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200",
      tiers: [
        { name: "Basic", price: 199, benefits: ["Monthly essay", "Community access"] },
        { name: "Pro", price: 399, benefits: ["Everything in Basic", "Unpublished chapters", "Workshop recordings"] },
        { name: "Premium", price: 699, benefits: ["Everything in Pro", "Manuscript feedback", "Priority support"] },
      ],
    },
  ];

  for (const seed of creators) {
    let user = await db.orm.public.User.where({ email: seed.email }).first();
    if (!user) {
      user = await db.orm.public.User.create({
        name: seed.name,
        email: seed.email,
        username: seed.username,
        passwordHash: creatorHash,
        role: "CREATOR",
        avatarUrl: seed.avatarUrl,
      });
    }

    let profile = await db.orm.public.CreatorProfile.where({
      userId: user.id,
    }).first();

    if (!profile) {
      profile = await db.orm.public.CreatorProfile.create({
        userId: user.id,
        displayName: seed.name,
        category: seed.category,
        bio: seed.bio,
        location: seed.location,
        website: seed.website,
        avatarUrl: seed.avatarUrl,
        followers: 1200,
        status: "Verified",
      });
    }

    const existingTiers = await db.orm.public.MembershipTier.where({
      creatorId: profile.id,
    }).all();

    if (existingTiers.length === 0) {
      for (const tier of seed.tiers) {
        await db.orm.public.MembershipTier.create({
          creatorId: profile.id,
          name: tier.name,
          price: tier.price,
          benefits: tier.benefits,
          isActive: true,
        });
      }
    }

    const existingPosts = await db.orm.public.Post.where({
      creatorId: profile.id,
    }).all();

    if (existingPosts.length === 0) {
      await db.orm.public.Post.create({
        creatorId: profile.id,
        title: "My new design process",
        excerpt: "A look behind the scenes.",
        content: "Full exclusive process breakdown for members.",
        access: "Pro",
        status: "Published",
      });
      await db.orm.public.Post.create({
        creatorId: profile.id,
        title: "Building in public",
        excerpt: "A look behind the scenes.",
        content: "Detailed premium update.",
        access: "Premium",
        status: "Published",
      });
      await db.orm.public.Post.create({
        creatorId: profile.id,
        title: "Creator resources",
        excerpt: "A look behind the scenes.",
        content: "Resources for basic and above members.",
        access: "Basic",
        status: "Published",
      });
      await db.orm.public.Post.create({
        creatorId: profile.id,
        title: "Welcome to my page",
        excerpt: "Public introduction.",
        content: "Everyone can read this post.",
        access: "Everyone",
        status: "Published",
      });
    }

    const existingProducts = await db.orm.public.Product.where({
      creatorId: profile.id,
    }).all();

    if (existingProducts.length === 0) {
      await db.orm.public.Product.create({
        creatorId: profile.id,
        title: `${seed.name} Starter Pack`,
        type: "Digital download",
        price: 799,
        imageUrl:
          "https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?w=400",
      });
    }
  }

  const aarav = await db.orm.public.CreatorProfile.where({
    displayName: "Aarav Creates",
  }).first();

  const existingPayments = await db.orm.public.Payment.all();

  if (aarav && existingPayments.length === 0) {
    const proTier = await db.orm.public.MembershipTier.where({
      creatorId: aarav.id,
      name: "Pro",
    }).first();

    if (proTier) {
      await db.orm.public.Subscription.create({
        userId: supporter.id,
        tierId: proTier.id,
        status: "Active",
      });

      const platformFee = Math.round(proTier.price * 0.05 * 100) / 100;
      await db.orm.public.Payment.create({
        userId: supporter.id,
        creatorId: aarav.id,
        grossAmount: Math.round((proTier.price + platformFee) * 100) / 100,
        platformFee,
        netAmount: proTier.price,
        status: "Successful",
      });
    }
  }

  const existingReports = await db.orm.public.Report.all();
  if (existingReports.length === 0) {
    const posts = await db.orm.public.Post.all();
    if (posts[0]) {
      await db.orm.public.Report.create({
        targetType: "Post",
        targetId: posts[0].id,
        targetLabel: posts[0].title,
        reason: "Sample report for moderation review.",
        reportedBy: "mayasupports",
        status: "Open",
      });
    }
  }

  console.log("Seed complete:");
  console.log("Admin: admin@craftfund.com / admin123");
  console.log("Supporter: supporter@craftfund.com / supporter123");
  console.log("Creator: aarav@craftfund.com / creator123");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => process.exit(0));