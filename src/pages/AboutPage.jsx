import React, { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Compass,
  Dumbbell,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Trophy,
  Send,
  Calendar,
} from 'lucide-react';
import {
  reviewsSupabase,
  isReviewsSupabaseConfigured,
  STORE_INFO,
} from '../lib/supabase';

const OUTDOOR_PRODUCTS = [
  'Cricket bats, leather & tennis balls, pads, gloves & kits',
  'Match footballs, shin guards, studs & training cones',
  'Volleyballs, outdoor basketballs & court nets',
  'Performance sports T-shirts, shorts, track pants & custom team jerseys',
];

const INDOOR_PRODUCTS = [
  'Badminton carbon rackets, shuttlecocks, grips & kit bags',
  'Tournament carrom boards, coins, strikers & accessories',
  'Table tennis bats, balls, chess sets & indoor games',
  'Championship trophies, cups & awards in custom heights',
];

const WHY_CHOOSE_ITEMS = [
  {
    icon: ShieldCheck,
    title: 'Authentic Product Quality',
    description:
      'Every bat, racket, ball, trophy, and piece of sportswear is inspected for durability, balance, and match-ready reliability.',
  },
  {
    icon: HeartHandshake,
    title: 'Customer Satisfaction First',
    description:
      'Honest guidance in selecting the right size, weight, and gear for beginners, school teams, and competitive players.',
  },
  {
    icon: Award,
    title: 'Reliable Service & Support',
    description:
      'Prompt local support in Thammampatti, transparent pricing, fast order fulfillment, and dedicated custom jersey callbacks.',
  },
];

function sortNewestFirst(list) {
  return [...list].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export default function AboutPage() {
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [customerName, setCustomerName] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchReviews() {
      if (!isReviewsSupabaseConfigured || !reviewsSupabase) {
        if (active) {
          setLoadError('Supabase review environment variables are not configured.');
          setLoadingReviews(false);
        }
        return;
      }

      setLoadError('');
      try {
        const { data, error } = await reviewsSupabase
          .from('reviews')
          .select('id, customer_name, rating, review_text, created_at')
          .order('created_at', { ascending: false });

        if (!active) return;

        if (error) {
          const isMissingTable =
            error.code === 'PGRST205' ||
            error.code === '42P01' ||
            error.message?.includes('reviews');
          setLoadError(
            isMissingTable
              ? 'The public.reviews table is not created in Supabase yet. Run supabase/migrations/002_reviews.sql in your Supabase SQL Editor to enable persistent reviews.'
              : error.message
          );
        } else {
          setReviews(sortNewestFirst(data || []));
        }
      } catch (err) {
        if (active) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load reviews from Supabase.');
        }
      } finally {
        if (active) setLoadingReviews(false);
      }
    }

    fetchReviews();
    return () => {
      active = false;
    };
  }, []);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitSuccess(false);

    const trimmedName = customerName.trim();
    const trimmedReview = reviewText.trim();

    if (rating < 1 || rating > 5) {
      setFormError('Please select a star rating between 1 and 5.');
      return;
    }
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setFormError('Please enter your name (2 to 80 characters).');
      return;
    }
    if (trimmedReview.length < 5 || trimmedReview.length > 1000) {
      setFormError('Please write a review before submitting (5 to 1000 characters).');
      return;
    }
    if (!isReviewsSupabaseConfigured || !reviewsSupabase) {
      setFormError('Supabase client is not configured.');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await reviewsSupabase
        .from('reviews')
        .insert({
          customer_name: trimmedName,
          rating,
          review_text: trimmedReview,
        })
        .select('id, customer_name, rating, review_text, created_at')
        .single();

      if (error) {
        throw new Error(
          error.code === 'PGRST205'
            ? 'The public.reviews table has not been created in Supabase yet. Apply supabase/migrations/002_reviews.sql first.'
            : error.message
        );
      }

      setReviews((prev) => sortNewestFirst([data, ...prev]));
      setRating(0);
      setHoverRating(0);
      setCustomerName('');
      setReviewText('');
      setSubmitSuccess(true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviews.length).toFixed(1)
      : null;

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 pt-6 space-y-10">
      {/* 1. About OG SPORTS HUB */}
      <section className="rounded-3xl bg-[#2D493B] text-[#F3EADB] p-7 sm:p-11 lg:p-12 shadow-xl relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute right-0 top-0 h-full w-1/3 bg-gradient-to-l from-[#FF7F50]/15 to-transparent pointer-events-none"
        />
        <div className="relative z-10 max-w-4xl space-y-5">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#FF7F50] px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#F3EADB]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>About OG SPORTS HUB</span>
          </span>

          <h1 className="font-display font-extrabold text-3xl sm:text-5xl leading-tight">
            Fueling Every Athlete Across{' '}
            <span className="text-[#FF7F50]">Thammampatti &amp; Beyond</span>
          </h1>

          <p className="text-sm sm:text-base text-[#F3EADB]/90 leading-relaxed">
            Located at {STORE_INFO.address}, <strong>OG SPORTS HUB</strong> was built with one
            clear purpose: bringing dependable, modern sports equipment, athletic wear, championship
            trophies, and custom team jerseys together under a single roof.
          </p>

          <p className="text-sm sm:text-base text-[#F3EADB]/80 leading-relaxed">
            Whether you are stepping onto a local cricket pitch, training for a school tournament,
            outfitting a corporate team, or setting up an indoor game room at home, our store is
            designed to give every player access to gear that performs as great as it looks.
          </p>
        </div>
      </section>

      {/* 2. Our Products (Indoor & Outdoor Sports Equipment) */}
      <section aria-labelledby="our-products-heading" className="space-y-5">
        <div className="space-y-1">
          <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF7F50]">
            Complete Sporting Range
          </span>
          <h2
            id="our-products-heading"
            className="font-display font-extrabold text-2xl sm:text-3xl text-[#2D493B]"
          >
            Our Products
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-3xl border border-[#2D493B]/15 bg-[#F3EADB] p-6 sm:p-8 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2D493B] text-[#FF7F50]">
                <Dumbbell className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#FF7F50]">
                  Field, Pitch &amp; Turf
                </p>
                <h3 className="font-display font-extrabold text-xl text-[#2D493B]">
                  Outdoor Sports Equipment &amp; Wear
                </h3>
              </div>
            </div>

            <ul className="space-y-2.5 text-sm text-[#2D493B]/85">
              {OUTDOOR_PRODUCTS.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#FF7F50] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-[#2D493B]/15 bg-[#F3EADB] p-6 sm:p-8 shadow-sm space-y-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FF7F50] text-[#F3EADB]">
                <Trophy className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#FF7F50]">
                  Court, Hall &amp; Awards
                </p>
                <h3 className="font-display font-extrabold text-xl text-[#2D493B]">
                  Indoor Sports Equipment &amp; Trophies
                </h3>
              </div>
            </div>

            <ul className="space-y-2.5 text-sm text-[#2D493B]/85">
              {INDOOR_PRODUCTS.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#FF7F50] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 3. Our Vision & Mission */}
      <section aria-labelledby="vision-mission-heading" className="space-y-5">
        <div className="space-y-1">
          <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF7F50]">
            Purpose &amp; Commitment
          </span>
          <h2
            id="vision-mission-heading"
            className="font-display font-extrabold text-2xl sm:text-3xl text-[#2D493B]"
          >
            Our Vision &amp; Mission
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-3xl bg-[#2D493B] text-[#F3EADB] p-7 sm:p-8 space-y-3 shadow-md">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#F3EADB]/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#FF7F50]">
              <Compass className="h-4 w-4" />
              <span>Our Vision</span>
            </div>
            <h3 className="font-display font-bold text-2xl">
              Inspire Everyday Play &amp; Sporting Excellence
            </h3>
            <p className="text-sm sm:text-base text-[#F3EADB]/85 leading-relaxed">
              To become the most trusted sports destination in Salem District where athletes of
              every age find premium equipment, stylish activewear, and team identity that builds
              confidence on and off the field.
            </p>
          </div>

          <div className="rounded-3xl border-2 border-[#2D493B] bg-[#F3EADB] text-[#2D493B] p-7 sm:p-8 space-y-3 shadow-sm">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#FF7F50] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#F3EADB]">
              <Target className="h-4 w-4" />
              <span>Our Mission</span>
            </div>
            <h3 className="font-display font-bold text-2xl">
              Deliver Quality, Value &amp; Personal Care
            </h3>
            <p className="text-sm sm:text-base text-[#2D493B]/85 leading-relaxed">
              We commit to offering genuine indoor and outdoor gear at fair prices, transparent
              per-size stock, bespoke team jersey consultations, and attentive customer support from
              the moment you browse to match day.
            </p>
          </div>
        </div>
      </section>

      {/* 4. Why Choose Us */}
      <section aria-labelledby="why-choose-heading" className="space-y-5">
        <div className="space-y-1">
          <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#FF7F50]">
            The OG Standard
          </span>
          <h2
            id="why-choose-heading"
            className="font-display font-extrabold text-2xl sm:text-3xl text-[#2D493B]"
          >
            Why Choose Us
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {WHY_CHOOSE_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-3xl border border-[#2D493B]/15 bg-[#F3EADB] p-6 sm:p-7 space-y-3 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#FF7F50]"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2D493B] text-[#FF7F50]">
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="font-display font-bold text-lg text-[#2D493B]">{item.title}</h3>
                <p className="text-sm text-[#2D493B]/80 leading-relaxed">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5 & 6. Customer Reviews & Ratings + Persistent Display */}
      <section
        aria-labelledby="reviews-heading"
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-2"
      >
        {/* Review Submission Form */}
        <div className="lg:col-span-5 rounded-3xl bg-[#2D493B] text-[#F3EADB] p-6 sm:p-8 shadow-lg space-y-5">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF7F50]">
              Share Your Experience
            </span>
            <h2 id="reviews-heading" className="font-display font-extrabold text-2xl sm:text-3xl">
              Customer Reviews &amp; Ratings
            </h2>
            <p className="text-xs sm:text-sm text-[#F3EADB]/80">
              Visited OG SPORTS HUB or ordered gear from us? Rate your experience below.
            </p>
          </div>

          <form onSubmit={handleReviewSubmit} className="space-y-4">
            {/* 1 to 5 Star Rating Selector */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#F3EADB]/85">
                Your Rating *
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = (hoverRating || rating) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => {
                        setRating(star);
                        setFormError('');
                      }}
                      aria-label={`Rate ${star} out of 5 stars`}
                      className="p-1.5 rounded-xl bg-[#F3EADB]/10 hover:bg-[#F3EADB]/20 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-[#FF7F50]"
                    >
                      <Star
                        className={`h-6 w-6 transition-colors ${
                          active
                            ? 'fill-[#FF7F50] text-[#FF7F50]'
                            : 'text-[#F3EADB]/40'
                        }`}
                      />
                    </button>
                  );
                })}
                {rating > 0 && (
                  <span className="ml-2 text-xs font-bold text-[#FF7F50]">
                    {rating} / 5 Stars
                  </span>
                )}
              </div>
            </div>

            {/* Customer Name */}
            <div className="space-y-1.5">
              <label
                htmlFor="review-name"
                className="block text-xs font-bold uppercase tracking-wider text-[#F3EADB]/85"
              >
                Your Name *
              </label>
              <input
                id="review-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter your name"
                className="w-full rounded-xl border border-[#F3EADB]/25 bg-[#F3EADB] px-4 py-3 text-sm font-medium text-[#2D493B] placeholder:text-[#2D493B]/50 focus:border-[#FF7F50] focus:outline-none"
              />
            </div>

            {/* Review Text */}
            <div className="space-y-1.5">
              <label
                htmlFor="review-text"
                className="block text-xs font-bold uppercase tracking-wider text-[#F3EADB]/85"
              >
                Your Review *
              </label>
              <textarea
                id="review-text"
                rows="4"
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Tell us about product quality, store service, or your experience..."
                className="w-full rounded-xl border border-[#F3EADB]/25 bg-[#F3EADB] px-4 py-3 text-sm font-medium text-[#2D493B] placeholder:text-[#2D493B]/50 focus:border-[#FF7F50] focus:outline-none"
              />
            </div>

            {formError && (
              <p className="rounded-xl bg-[#FF7F50]/20 border border-[#FF7F50] px-3.5 py-2.5 text-xs font-bold text-[#F3EADB]">
                {formError}
              </p>
            )}

            {submitSuccess && (
              <p className="rounded-xl bg-[#F3EADB] px-3.5 py-2.5 text-xs font-bold text-[#2D493B] flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#FF7F50] shrink-0" />
                <span>Thank you! Your review has been published.</span>
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#FF7F50] px-6 py-3.5 text-sm font-bold text-[#F3EADB] hover:bg-[#F3EADB] hover:text-[#2D493B] transition-colors disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>{submitting ? 'Submitting Review...' : 'Submit Review'}</span>
            </button>
          </form>
        </div>

        {/* Display Reviews (Newest First) */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#2D493B]/15 bg-[#F3EADB] px-5 py-4">
            <div>
              <h3 className="font-display font-extrabold text-xl text-[#2D493B]">
                Verified Customer Feedback
              </h3>
              <p className="text-xs text-[#2D493B]/70">
                Showing newest reviews first ({reviews.length}{' '}
                {reviews.length === 1 ? 'review' : 'reviews'})
              </p>
            </div>

            {averageRating && (
              <div className="inline-flex items-center gap-2 rounded-full bg-[#2D493B] px-4 py-2 text-[#F3EADB]">
                <Star className="h-4 w-4 fill-[#FF7F50] text-[#FF7F50]" />
                <span className="font-display font-extrabold text-sm">{averageRating} / 5.0</span>
              </div>
            )}
          </div>

          {loadingReviews ? (
            <div className="space-y-3">
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="h-32 rounded-2xl bg-[#2D493B]/[0.06] animate-pulse"
                />
              ))}
            </div>
          ) : loadError ? (
            <div className="rounded-3xl border border-[#FF7F50] bg-[#FF7F50]/10 p-6 space-y-2">
              <p className="font-display font-bold text-base text-[#2D493B]">
                Reviews Database Setup Required
              </p>
              <p className="text-sm text-[#2D493B]/85">{loadError}</p>
            </div>
          ) : reviews.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#2D493B]/25 bg-[#F3EADB] p-10 text-center space-y-2">
              <Star className="h-9 w-9 text-[#FF7F50] mx-auto" />
              <p className="font-display font-bold text-lg text-[#2D493B]">
                No customer reviews submitted yet
              </p>
              <p className="text-sm text-[#2D493B]/75 max-w-md mx-auto">
                Be the first to share a rating and review for OG SPORTS HUB using the form on the left.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="rounded-2xl border border-[#2D493B]/15 bg-[#F3EADB] p-5 sm:p-6 shadow-sm space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-1">
                      <h4 className="font-display font-bold text-base text-[#2D493B]">
                        {rev.customer_name}
                      </h4>
                      <div className="flex items-center gap-1" aria-label={`${rev.rating} out of 5 stars`}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-4 w-4 ${
                              star <= Number(rev.rating)
                                ? 'fill-[#FF7F50] text-[#FF7F50]'
                                : 'text-[#2D493B]/20'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <time
                      dateTime={rev.created_at}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2D493B]/65"
                    >
                      <Calendar className="h-3.5 w-3.5 text-[#FF7F50]" />
                      <span>
                        {new Date(rev.created_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </time>
                  </div>

                  <p className="text-sm text-[#2D493B]/90 leading-relaxed whitespace-pre-line">
                    {rev.review_text}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
