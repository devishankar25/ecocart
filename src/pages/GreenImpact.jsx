import { useCallback, useEffect, useMemo, useState } from 'react'
import { Award, CheckCircle2, Leaf, LoaderCircle, Recycle, Target } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import AccountNavigation from '../components/AccountNavigation'

function MetricCard({ icon: Icon, label, value, note }) {
  return (
    <article className="rounded-2xl border border-green-100 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-gray-500">{label}</p>
          <p className="mt-2 text-3xl font-bold text-green-900">{value}</p>
          <p className="mt-2 text-xs text-gray-500">{note}</p>
        </div>
        <span className="rounded-xl bg-green-50 p-3 text-green-700">
          <Icon size={22} />
        </span>
      </div>
    </article>
  )
}

export default function GreenImpact() {
  const { user } = useAuth()
  const [orders, setOrders] = useState([])
  const [rewards, setRewards] = useState([])
  const [redemptions, setRedemptions] = useState([])
  const [challenges, setChallenges] = useState([])
  const [participation, setParticipation] = useState([])
  const [availablePoints, setAvailablePoints] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [joining, setJoining] = useState('')

  const fetchImpact = useCallback(async () => {
      const [
        ordersResult,
        rewardsResult,
        balanceResult,
        redemptionsResult,
        challengesResult,
        participationResult
      ] = await Promise.all([
        supabase
          .from('orders')
          .select('id, status, order_items(quantity, eco_score)')
          .eq('user_id', user.id),
        supabase
          .from('rewards')
          .select('id, points, description, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase.rpc('get_reward_balance'),
        supabase
          .from('reward_redemptions')
          .select('id, points_redeemed, discount_amount, refunded_at, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('challenges')
          .select('id, title, description, metric, target_count, points_reward')
          .eq('is_active', true)
          .order('created_at', { ascending: true }),
        supabase
          .from('user_challenges')
          .select('id, challenge_id, progress, completed_at')
          .eq('user_id', user.id)
      ])

      const failedResult = [
        ordersResult,
        rewardsResult,
        balanceResult,
        redemptionsResult,
        challengesResult,
        participationResult
      ].find(result => result.error)

      if (failedResult) throw failedResult.error

      return {
        orders: ordersResult.data || [],
        rewards: rewardsResult.data || [],
        pointsBalance: balanceResult.data,
        redemptions: redemptionsResult.data || [],
        challenges: challengesResult.data || [],
        participation: participationResult.data || []
      }
  }, [user])

  useEffect(() => {
    let active = true

    fetchImpact()
      .then(data => {
        if (!active) return
        setOrders(data.orders)
        setRewards(data.rewards)
        setAvailablePoints(Math.max(0, Number(data.pointsBalance) || 0))
        setRedemptions(data.redemptions)
        setChallenges(data.challenges)
        setParticipation(data.participation)
        setLoading(false)
      })
      .catch(loadError => {
        console.error('Green impact loading error:', loadError)
        if (!active) return
        setError(loadError.message || 'Unable to load your impact details.')
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [fetchImpact, reloadKey])

  const refreshImpact = () => {
    setLoading(true)
    setError('')
    setReloadKey(key => key + 1)
  }

  const stats = useMemo(() => {
    const deliveredOrders = orders.filter(order => order.status === 'delivered')
    const purchasedUnits = deliveredOrders.reduce(
      (total, order) => total + (order.order_items || []).reduce(
        (orderTotal, item) => orderTotal + Number(item.quantity || 0),
        0
      ),
      0
    )
    const highEcoScoreUnits = deliveredOrders.reduce(
      (total, order) => total + (order.order_items || []).reduce(
        (orderTotal, item) => orderTotal + (
          Number(item.eco_score) >= 70 ? Number(item.quantity || 0) : 0
        ),
        0
      ),
      0
    )
    return {
      deliveredOrders: deliveredOrders.length,
      purchasedUnits,
      highEcoScoreUnits,
      pointsBalance: availablePoints,
      completedChallenges: participation.filter(item => item.completed_at).length
    }
  }, [orders, participation, availablePoints])

  const joinedChallenges = useMemo(
    () => new Map(participation.map(item => [item.challenge_id, item])),
    [participation]
  )

  const joinChallenge = async (challengeId) => {
    setJoining(challengeId)
    try {
      const { error: joinError } = await supabase.rpc('join_challenge', {
        p_challenge_id: challengeId
      })

      if (joinError) {
        toast.error(joinError.message)
      } else {
        toast.success('Challenge added to your impact plan.')
        refreshImpact()
      }
    } catch (joinError) {
      console.error('Challenge join error:', joinError)
      toast.error(joinError.message || 'Unable to join this challenge.')
    } finally {
      setJoining('')
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-green-800" role="status">
        <LoaderCircle className="animate-spin" />
        Loading your green impact...
      </div>
    )
  }

  return (
    <main className="min-h-[60vh] bg-[#f7f8f2] px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <AccountNavigation />
        <header className="mb-10">
          <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.2em] text-green-700">
            <Leaf size={18} />
            YOUR SUSTAINABLE SHOPPING JOURNEY
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-green-950 md:text-4xl">
            My Green Impact
          </h1>
          <p className="mt-3 max-w-2xl text-gray-600">
            See the difference your delivered EcoCart purchases and completed challenges have made.
          </p>
        </header>

        {error && (
          <div className="mb-8 rounded-xl border border-red-200 bg-red-50 p-5 text-red-800" role="alert">
            <p>{error}</p>
            <button
              type="button"
              onClick={refreshImpact}
              className="mt-3 font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5" aria-label="Impact summary">
          <MetricCard
            icon={Recycle}
            label="Sustainable products"
            value={stats.purchasedUnits}
            note={`${stats.deliveredOrders} delivered orders`}
          />
          <MetricCard
            icon={Leaf}
            label="Estimated items avoided"
            value={stats.highEcoScoreUnits}
            note="One disposable alternative per delivered Eco Score 70+ item"
          />
          <MetricCard
            icon={Award}
            label="Available green points"
            value={stats.pointsBalance}
            note="1 point per full ₹100 after delivery · 10 points = ₹1"
          />
          <MetricCard
            icon={CheckCircle2}
            label="Challenges completed"
            value={stats.completedChallenges}
            note="Earn points from verified deliveries"
          />
        </section>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.3fr_0.7fr]">
          <section>
            <div className="mb-5 flex items-center gap-3">
              <Target className="text-green-700" />
              <div>
                <h2 className="text-2xl font-bold text-green-950">Sustainability challenges</h2>
                <p className="mt-1 text-sm text-gray-500">Progress is updated from delivered orders.</p>
              </div>
            </div>

            {challenges.length === 0 ? (
              <div className="rounded-2xl bg-white p-8 text-center text-gray-600">
                No active challenges right now. Check back soon.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {challenges.map(challenge => {
                  const joined = joinedChallenges.get(challenge.id)
                  const progress = joined
                    ? Math.min(joined.progress, challenge.target_count)
                    : 0
                  const percentage = Math.min(100, (progress / challenge.target_count) * 100)

                  return (
                    <article key={challenge.id} className="rounded-2xl bg-white p-6 shadow-sm">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="font-bold text-gray-900">{challenge.title}</h3>
                          <p className="mt-2 text-sm leading-6 text-gray-600">{challenge.description}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-800">
                          +{challenge.points_reward} pts
                        </span>
                      </div>

                      {joined ? (
                        <>
                          <div className="mt-5 flex justify-between text-sm text-gray-600">
                            <span>{joined.completed_at ? 'Completed' : 'Progress'}</span>
                            <span>{progress}/{challenge.target_count}</span>
                          </div>
                          <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
                            <div
                              className="h-full rounded-full bg-green-600 transition-all"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          {joined.completed_at && (
                            <p className="mt-3 text-sm font-medium text-green-700">
                              Challenge complete — points added to your rewards.
                            </p>
                          )}
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={joining === challenge.id || Boolean(error)}
                          onClick={() => joinChallenge(challenge.id)}
                          className="mt-5 rounded-xl bg-green-700 px-5 py-2.5 font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {joining === challenge.id ? 'Joining...' : 'Join challenge'}
                        </button>
                      )}
                    </article>
                  )
                })}
              </div>
            )}
          </section>

          <section>
            <div className="mb-5 flex items-center gap-3">
              <Award className="text-green-700" />
              <div>
                <h2 className="text-2xl font-bold text-green-950">Points activity</h2>
                <p className="mt-1 text-sm text-gray-500">Points are earned after delivery.</p>
              </div>
            </div>
            <div className="divide-y rounded-2xl bg-white px-5 shadow-sm">
              {rewards.length === 0 ? (
                <p className="py-8 text-center text-gray-500">
                  Your reward activity will appear here.
                </p>
              ) : rewards.map(reward => (
                <div key={reward.id} className="flex items-start justify-between gap-4 py-4">
                  <div>
                    <p className="font-medium text-gray-900">{reward.description}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {new Date(reward.created_at).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  <span className="whitespace-nowrap font-bold text-green-700">
                    +{reward.points} pts
                  </span>
                </div>
              ))}
              {redemptions.map(redemption => (
                <div key={redemption.id} className="flex items-start justify-between gap-4 py-4">
                  <div>
                    <p className="font-medium text-gray-900">
                      {redemption.refunded_at ? 'Points returned after cancellation' : 'Points used at checkout'}
                    </p>
                    {!redemption.refunded_at && (
                      <p className="mt-1 text-xs text-gray-500">
                        ₹{Number(redemption.discount_amount).toFixed(2)} discount
                      </p>
                    )}
                  </div>
                  <span className={`whitespace-nowrap font-bold ${redemption.refunded_at ? 'text-green-700' : 'text-gray-600'}`}>
                    {redemption.refunded_at ? '+' : '-'}{redemption.points_redeemed} pts
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <p className="mt-10 rounded-xl bg-green-50 p-4 text-sm leading-6 text-green-900">
          Eco Scores use EcoCart’s project-defined material, packaging, and durability formula.
          They are estimates for this project, not independent environmental certifications.
          One higher-scoring delivered product is counted as one estimated disposable-item alternative.
        </p>
      </div>
    </main>
  )
}
