import React, { useCallback, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { supabase } from '../lib/supabase'
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config/env'

type Status = 'idle' | 'running' | 'pass' | 'fail' | 'skip'
interface TestResult {
  name: string
  status: Status
  detail?: string
}

const ICON: Record<Status, string> = {
  idle: '○',
  running: '…',
  pass: '✓',
  fail: '✗',
  skip: '—',
}
const COLOR: Record<Status, string> = {
  idle: '#475569',
  running: '#FBBF24',
  pass: '#34D399',
  fail: '#F87171',
  skip: '#64748B',
}

export default function SupabaseTest() {
  const [tests, setTests] = useState<TestResult[]>([])
  const [running, setRunning] = useState(false)

  const upsert = useCallback((name: string, status: Status, detail?: string) => {
    setTests(prev => {
      const idx = prev.findIndex(t => t.name === name)
      const entry: TestResult = { name, status, detail }
      if (idx >= 0) {
        const next = [...prev]
        next[idx] = entry
        return next
      }
      return [...prev, entry]
    })
  }, [])

  const runTests = useCallback(async () => {
    setTests([])
    setRunning(true)

    // ── 1. URL reachability ──────────────────────────────────
    upsert('1  URL reachable', 'running')
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/`, {
        headers: { apikey: SUPABASE_ANON_KEY },
      })
      // Any HTTP response = server is up. Network errors throw instead.
      upsert('1  URL reachable', 'pass', `HTTP ${res.status} — server responded`)
    } catch (e: any) {
      upsert('1  URL reachable', 'fail', e.message)
      setRunning(false)
      return
    }

    // ── 2. Supabase client init ──────────────────────────────
    upsert('2  Client + session', 'running')
    const { error: sessionErr } = await supabase.auth.getSession()
    if (sessionErr) {
      upsert('2  Client + session', 'fail', sessionErr.message)
      setRunning(false)
      return
    }
    upsert('2  Client + session', 'pass', 'Client initialized, session checked')

    // ── 3. Sign in or sign up a fixed test account ───────────
    // We reuse the same account so we never hit Supabase's email rate limit.
    const testEmail = 'invoicio-test@example.com'
    const testPassword = 'TestInvoicio1234!'

    upsert('3  Sign up / sign in', 'running')

    // Try sign-in first (account may already exist from a previous run)
    let { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
      email: testEmail,
      password: testPassword,
    })

    if (authErr) {
      // Account doesn't exist yet — create it once
      const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
        email: testEmail,
        password: testPassword,
      })
      if (signUpErr) {
        const hint = signUpErr.message.toLowerCase().includes('rate limit')
          ? `${signUpErr.message}\n→ Go to Supabase → Auth → Providers → Email → disable "Confirm email", then re-run.`
          : signUpErr.message
        upsert('3  Sign up / sign in', 'fail', hint)
        setRunning(false)
        return
      }
      authData = signUpData as typeof authData
    }

    const user = authData?.user
    const session = authData?.session

    if (!user) {
      upsert('3  Sign up / sign in', 'fail', 'No user returned')
      setRunning(false)
      return
    }

    if (!session) {
      upsert('3  Sign up / sign in', 'skip',
        'No session — email confirmation is still ON.\nGo to Supabase → Auth → Providers → Email → disable "Confirm email", then re-run.')
      upsert('4  Profile trigger', 'skip', 'Needs active session')
      upsert('5  Templates RLS', 'skip', 'Needs active session')
      upsert('6  Doc number RPC', 'skip', 'Needs active session')
      setRunning(false)
      return
    }

    upsert('3  Sign up / sign in', 'pass', user.email ?? testEmail)

    // ── 4. Profile auto-created by trigger ───────────────────
    upsert('4  Profile trigger', 'running')
    await new Promise(r => setTimeout(r, 800))
    const { data: profile, error: profileErr } = await supabase
      .from('users_profiles')
      .select('id, email, est_count, inv_count, rec_count')
      .eq('id', user.id)
      .single()

    if (profileErr) {
      upsert('4  Profile trigger', 'fail', profileErr.message)
    } else {
      upsert('4  Profile trigger', 'pass', `Row created · est:${profile.est_count} inv:${profile.inv_count} rec:${profile.rec_count}`)
    }

    // ── 5. Templates RLS (authenticated read) ────────────────
    upsert('5  Templates RLS', 'running')
    const { data: templates, error: templatesErr } = await supabase
      .from('templates')
      .select('id, name, document_type')
      .limit(12)

    if (templatesErr) {
      upsert('5  Templates RLS', 'fail', templatesErr.message)
    } else if (!templates?.length) {
      upsert('5  Templates RLS', 'fail', 'No templates — seed data may not have run')
    } else {
      const types = [...new Set(templates.map(t => t.document_type))].join(', ')
      upsert('5  Templates RLS', 'pass', `${templates.length} templates · ${types}`)
    }

    // ── 6. get_next_document_number RPC ──────────────────────
    upsert('6  Doc number RPC', 'running')
    const { data: invNum, error: rpcErr } = await supabase.rpc('get_next_document_number', {
      p_user_id: user.id,
      p_type: 'invoice',
    })
    if (rpcErr) {
      upsert('6  Doc number RPC', 'fail', rpcErr.message)
    } else {
      upsert('6  Doc number RPC', 'pass', `Generated: ${invNum}`)
    }

    await supabase.auth.signOut()
    setRunning(false)
  }, [upsert])

  useEffect(() => { runTests() }, [runTests])

  const passed = tests.filter(t => t.status === 'pass').length
  const failed = tests.filter(t => t.status === 'fail').length
  const skipped = tests.filter(t => t.status === 'skip').length

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: '#0F172A' }}
      contentContainerStyle={{ padding: 24, paddingBottom: 48 }}
    >
      <View style={{ marginBottom: 24 }}>
        <Text style={{ color: '#F8FAFC', fontSize: 18, fontWeight: '600', marginBottom: 4 }}>
          Supabase Connection Tests
        </Text>
        <Text style={{ color: '#475569', fontSize: 11, fontFamily: 'monospace' }}>
          {SUPABASE_URL}
        </Text>
      </View>

      {tests.map(test => (
        <View
          key={test.name}
          style={{
            backgroundColor: '#1E293B',
            borderRadius: 12,
            padding: 14,
            marginBottom: 10,
            borderLeftWidth: 3,
            borderLeftColor: COLOR[test.status],
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {test.status === 'running' ? (
              <ActivityIndicator size="small" color={COLOR.running} />
            ) : (
              <Text style={{ color: COLOR[test.status], fontSize: 14, fontWeight: '700', width: 16 }}>
                {ICON[test.status]}
              </Text>
            )}
            <Text style={{ color: '#F8FAFC', fontSize: 13, fontWeight: '500', flex: 1 }}>
              {test.name}
            </Text>
          </View>
          {test.detail ? (
            <Text style={{ color: '#94A3B8', fontSize: 11, marginTop: 6, marginLeft: 26, lineHeight: 16 }}>
              {test.detail}
            </Text>
          ) : null}
        </View>
      ))}

      {!running && tests.length > 0 && (
        <View style={{ marginTop: 8 }}>
          <Text style={{ color: '#64748B', fontSize: 12, textAlign: 'center', marginBottom: 14 }}>
            {passed} passed · {failed} failed · {skipped} skipped
          </Text>
          <TouchableOpacity
            onPress={runTests}
            style={{ backgroundColor: '#4F46E5', borderRadius: 12, padding: 14, alignItems: 'center' }}
          >
            <Text style={{ color: '#fff', fontWeight: '600', fontSize: 13 }}>Run again</Text>
          </TouchableOpacity>
          <Text style={{ color: '#334155', fontSize: 10, textAlign: 'center', marginTop: 12 }}>
            Test user is signed out after each run.{'\n'}Delete it from Supabase → Authentication → Users.
          </Text>
        </View>
      )}
    </ScrollView>
  )
}
