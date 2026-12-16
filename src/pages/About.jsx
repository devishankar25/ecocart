import { Link } from 'react-router-dom'
import { ArrowRight, Award, Leaf, PackageCheck, ShieldCheck } from 'lucide-react'

const faqs = [
  {
    question: 'Is the Eco Score an official certification?',
    answer: 'No. It is EcoCart’s project-defined estimate, calculated from material (40%), packaging (30%), and durability (30%) scores.'
  },
  {
    question: 'When do I earn Green Reward points?',
    answer: 'Points are credited after an order is marked delivered: 1 point per full ₹100 of net order value. Ten points can be used for ₹1 off a future order, subject to the checkout limit.'
  },
  {
    question: 'Does checkout charge real money?',
    answer: 'No. Checkout is a clearly labeled project demo. It records the order in EcoCart but does not connect to a payment provider or charge you.'
  },
  {
    question: 'Where can I follow an order?',
    answer: 'Sign in and open My Orders to see its current status, items, total, and shipping address.'
  },
  {
    question: 'How do I contact the store team?',
    answer: 'Sign in and submit a support request on the Contact page. Your request is visible to you and authorized administrators in the store dashboard.'
  }
]

export default function About() {
  return (
    <main className="min-h-[60vh] bg-[#f7f8f2] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <section className="overflow-hidden rounded-3xl bg-linear-to-br from-green-950 via-green-900 to-emerald-800 p-7 text-white shadow-sm sm:p-12">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-lime-100">
            <Leaf size={15} /> About EcoCart
          </p>
          <h1 className="mt-6 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">
            Thoughtful everyday choices, made easier.
          </h1>
          <p className="mt-5 max-w-2xl leading-7 text-green-50/85">
            EcoCart is a sustainable-shopping project where customers can explore reusable everyday products,
            manage orders, and learn how the store’s Eco Score and Green Rewards algorithms work.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/shop" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-bold text-green-900 transition hover:bg-green-50">
              Explore products <ArrowRight size={17} />
            </Link>
            <Link to="/contact" className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-5 py-3 font-bold text-white transition hover:bg-white/10">
              Contact the team
            </Link>
          </div>
        </section>

        <section className="mt-8 grid gap-4 md:grid-cols-3" aria-label="About EcoCart features">
          {[
            { icon: PackageCheck, title: 'A complete store journey', text: 'Browse the Supabase-backed catalog, save products, check out, and follow order status from your account.' },
            { icon: Award, title: 'Transparent project algorithms', text: 'Eco Scores, reward points, and sales analytics are calculated from defined rules and database records.' },
            { icon: ShieldCheck, title: 'Customer and admin roles', text: 'Customer pages are separated from the admin workspace, with database policies enforcing access.' }
          ].map(({ icon: Icon, title, text }) => (
            <article key={title} className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
              <span className="grid size-11 place-items-center rounded-xl bg-green-50 text-green-800">
                <Icon size={21} />
              </span>
              <h2 className="mt-4 font-bold text-green-950">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
            </article>
          ))}
        </section>

        <section id="faq" className="mt-12 scroll-mt-24">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-green-700">Helpful answers</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-green-950">Frequently asked questions</h2>
          <div className="mt-6 divide-y divide-slate-100 rounded-2xl border border-slate-100 bg-white px-6 shadow-sm">
            {faqs.map(item => (
              <article key={item.question} className="py-5">
                <h3 className="font-bold text-slate-900">{item.question}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{item.answer}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
