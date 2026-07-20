import React, { useEffect, useRef, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Modal,
  Pressable,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { RouteProp, useNavigation, NavigationProp } from '@react-navigation/native'
import { ChevronLeft, Trash2, Users, Search } from 'lucide-react-native'
import { CreateStackParams, RootStackParams } from '../../navigation/types'
import { useAuth } from '../../hooks/useAuth'
import { getProfile } from '../../services/profile'
import { getDocumentWithDetails, createDocument, updateDocumentFull, convertDocument, updateDocumentSenderLogo } from '../../services/documents'
import { findClientMatches, createClient, getClients, getClient } from '../../services/clients'
import { symbolFor } from '../../constants/currencies'
import { showAlert } from '../../components/AppAlert'
import { BusinessProfileSetupModal } from '../../components/profile/BusinessProfileSetupModal'
import { DocumentType, UserProfile, LineItem, Client } from '../../types/database'
import Loader from '../../components/Loader'
import DateField from '../../components/DateField'
import {
  formatUnitField,
  hasNoLeadingNumber,
  hasTextBeforeNumber,
  lineItemTotal,
  parseUnitField,
} from '../../utils/lineItems'
import {
  isBusinessProfileComplete,
  markProfilePromptShownThisLogin,
} from '../../utils/profilePrompt'
import { navigateRootToBusinessProfile } from '../../navigation/navigationHelpers'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const isValidDate = (value: string) => DATE_RE.test(value) && !isNaN(new Date(`${value}T00:00:00`).getTime())

type Props = {
  navigation: NativeStackNavigationProp<CreateStackParams, 'DocumentDetails'>
  route: RouteProp<CreateStackParams, 'DocumentDetails'>
}

interface ItemForm {
  _key: string
  description: string
  unit: string
  unit_price: string
}

const today = () => new Date().toISOString().split('T')[0]
const parseIsoDate = (value: string): Date | undefined => {
  if (!value || !DATE_RE.test(value)) return undefined
  const parsed = new Date(`${value}T12:00:00`)
  return Number.isNaN(parsed.getTime()) ? undefined : parsed
}
const newItem = (): ItemForm => ({
  _key: String(Date.now() + Math.random()),
  description: '',
  unit: '',
  unit_price: '',
})

const PAYMENT_METHODS = ['Bank transfer', 'Cash', 'POS', 'Cheque']

const DOC_TITLE: Record<DocumentType, string> = {
  estimate: 'Estimate details',
  invoice: 'Invoice details',
  receipt: 'Receipt details',
}

export default function DocumentDetailsScreen({ navigation, route }: Props) {
  const { templateId, documentType, parentId, clientId: presetClientId, editDocumentId } = route.params
  const { user } = useAuth()
  const rootNav = useNavigation<NavigationProp<RootStackParams>>()
  const scrollRef = useRef<ScrollView>(null)

  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loadingInit, setLoadingInit] = useState(true)
  const [saving, setSaving] = useState(false)
  const [carriedOver, setCarriedOver] = useState(false)
  const [showProfilePrompt, setShowProfilePrompt] = useState(false)

  // Client
  const [clientName, setClientName] = useState('')
  const [clientEmail, setClientEmail] = useState('')
  const [clientPhone, setClientPhone] = useState('')
  const [clientAddress, setClientAddress] = useState('')
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null)
  const [clientTaxId, setClientTaxId] = useState('')
  const [clientSuggestions, setClientSuggestions] = useState<Client[]>([])
  const [showClientPicker, setShowClientPicker] = useState(false)
  const [allClients, setAllClients] = useState<Client[]>([])
  const [loadingClients, setLoadingClients] = useState(false)
  const [clientPickerSearch, setClientPickerSearch] = useState('')

  // Dates
  const [issueDate, setIssueDate] = useState(today())
  const [dueDate, setDueDate] = useState('')
  const [validUntil, setValidUntil] = useState('')
  const [paidDate, setPaidDate] = useState(today())
  const [paymentMethod, setPaymentMethod] = useState('Bank transfer')
  const [paymentRef, setPaymentRef] = useState('')

  // Line items
  const [lineItems, setLineItems] = useState<ItemForm[]>([newItem()])
  const [readonlyItems, setReadonlyItems] = useState<LineItem[]>([])

  // Financial
  const [vatRate, setVatRate] = useState('')
  const [discountAmount, setDiscountAmount] = useState('')
  const [bankName, setBankName] = useState('')
  const [accountName, setAccountName] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [sortCode, setSortCode] = useState('')

  // Notes & terms
  const [notes, setNotes] = useState('')
  const [terms, setTerms] = useState('')

  useEffect(() => {
    if (!user) return
    const init = async () => {
      const [profileRes, parentRes, presetClientRes, editRes] = (await Promise.all([
        getProfile(user.id),
        parentId ? getDocumentWithDetails(parentId) : Promise.resolve(null),
        presetClientId && !parentId ? getClient(presetClientId) : Promise.resolve(null),
        editDocumentId ? getDocumentWithDetails(editDocumentId) : Promise.resolve(null),
      ])) as any[]

      if (profileRes.data) {
        setProfile(profileRes.data as unknown as UserProfile)
      }

      if (editRes?.data) {
        // Editing an existing document — load everything it already has.
        const doc = editRes.data as any
        if (doc.recipient) {
          setClientName(doc.recipient.name ?? '')
          setClientEmail(doc.recipient.email ?? '')
          setClientPhone(doc.recipient.phone ?? '')
          setClientAddress(doc.recipient.address ?? '')
          setSelectedClientId(doc.recipient.client_id ?? null)
          setClientTaxId(doc.recipient.tax_id ?? '')
        }
        setIssueDate(doc.issue_date ?? today())
        setDueDate(doc.due_date ?? '')
        setValidUntil(doc.valid_until ?? '')
        setPaidDate(doc.paid_date ?? today())
        setPaymentMethod(doc.payment_method ?? 'Bank transfer')
        setPaymentRef(doc.payment_reference ?? '')
        setVatRate(doc.vat_rate != null ? String(doc.vat_rate) : '')
        setDiscountAmount(doc.discount_amount ? String(doc.discount_amount) : '')
        setNotes(doc.notes ?? '')
        setTerms(doc.terms ?? '')
        if (doc.bank_details) {
          setBankName(doc.bank_details.bank_name ?? '')
          setAccountName(doc.bank_details.account_name ?? '')
          setAccountNumber(doc.bank_details.account_number ?? '')
          setSortCode(doc.bank_details.sort_code ?? '')
        }
        const items = ((doc.line_items ?? []) as LineItem[]).slice().sort((a, b) => a.position - b.position)
        if (documentType === 'receipt') {
          setReadonlyItems(items)
        } else {
          setLineItems(
            items.length > 0
              ? items.map(li => ({
                  _key: li.id,
                  description: li.description,
                  unit: formatUnitField(li.unit, li.quantity),
                  unit_price: String(li.unit_price),
                }))
              : [newItem()]
          )
        }
      } else if (parentRes?.data) {
        const parent = parentRes.data as any
        setCarriedOver(true)
        // Carry over client
        if (parent.recipient) {
          setClientName(parent.recipient.name ?? '')
          setClientEmail(parent.recipient.email ?? '')
          setClientPhone(parent.recipient.phone ?? '')
          setClientAddress(parent.recipient.address ?? '')
          setSelectedClientId(parent.recipient.client_id ?? null)
          setClientTaxId(parent.recipient.tax_id ?? '')
        }
        // Carry over bank details
        if (parent.bank_details) {
          setBankName(parent.bank_details.bank_name ?? '')
          setAccountName(parent.bank_details.account_name ?? '')
          setAccountNumber(parent.bank_details.account_number ?? '')
          setSortCode(parent.bank_details.sort_code ?? '')
        }
        setNotes(parent.notes ?? '')
        setTerms(parent.terms ?? '')
        if (parent.vat_rate != null) {
          setVatRate(String(parent.vat_rate))
        } else if (profileRes.data?.default_vat_rate != null && documentType === 'invoice') {
          setVatRate(String(profileRes.data.default_vat_rate))
        }
        if (parent.discount_amount) {
          setDiscountAmount(String(parent.discount_amount))
        }
        // For receipt: show items as read-only
        if (documentType === 'receipt') {
          setReadonlyItems(parent.line_items ?? [])
        } else {
          setLineItems(
            (parent.line_items ?? []).map((li: LineItem) => ({
              _key: li.id,
              description: li.description,
              unit: formatUnitField(li.unit, li.quantity),
              unit_price: String(li.unit_price),
            }))
          )
        }
      } else {
        if (
          documentType === 'invoice' &&
          profileRes.data?.default_vat_rate != null
        ) {
          setVatRate(String(profileRes.data.default_vat_rate))
        }
        if (presetClientRes?.data) {
          // Started from a client's page — pre-fill that client
          const c = presetClientRes.data
          setClientName(c.name ?? '')
          setClientEmail(c.email ?? '')
          setClientPhone(c.phone ?? '')
          setClientAddress(c.address ?? '')
          setSelectedClientId(c.id)
          setClientTaxId(c.tax_id ?? '')
        }
      }

      setLoadingInit(false)
    }
    init()
  }, [user, parentId, documentType, presetClientId, editDocumentId])

  // ── Client autocomplete ───────────────────────────────────────

  useEffect(() => {
    if (!user || selectedClientId || clientName.trim().length < 2) {
      setClientSuggestions([])
      return
    }
    const timeout = setTimeout(async () => {
      const { data } = await findClientMatches(user.id, clientName.trim())
      setClientSuggestions(data ?? [])
    }, 300)
    return () => clearTimeout(timeout)
  }, [user, clientName, selectedClientId])

  useEffect(() => {
    if (loadingInit || !user || !profile) return
    if (isBusinessProfileComplete(profile)) {
      setShowProfilePrompt(false)
      return
    }
    markProfilePromptShownThisLogin(user.id)
    setShowProfilePrompt(true)
  }, [profile, loadingInit, user])

  const goToBusinessProfile = () => {
    setShowProfilePrompt(false)
    // Close CreateFlow modal, then open Settings → Business profile
    rootNav.goBack()
    setTimeout(() => {
      navigateRootToBusinessProfile(rootNav)
    }, 250)
  }

  const pickClient = (client: Client) => {
    setClientName(client.name)
    setClientEmail(client.email ?? '')
    setClientPhone(client.phone ?? '')
    setClientAddress(client.address ?? '')
    setClientTaxId(client.tax_id ?? '')
    setSelectedClientId(client.id)
    setClientSuggestions([])
  }

  const onChangeClientName = (value: string) => {
    setClientName(value)
    setSelectedClientId(null)
    setClientTaxId('')
  }

  const openClientPicker = async () => {
    setShowClientPicker(true)
    if (!user || allClients.length > 0) return
    setLoadingClients(true)
    const { data } = await getClients(user.id)
    if (data) setAllClients(data)
    setLoadingClients(false)
  }

  const selectFromPicker = (client: Client) => {
    pickClient(client)
    setShowClientPicker(false)
    setClientPickerSearch('')
  }

  const filteredPickerClients = clientPickerSearch.trim()
    ? allClients.filter(c => c.name.toLowerCase().includes(clientPickerSearch.trim().toLowerCase()))
    : allClients

  // ── Calculations ───────────────────────────────────────────

  const subtotal = documentType === 'receipt'
    ? readonlyItems.reduce((s, i) => s + i.total_price, 0)
    : lineItems.reduce((s, i) => s + lineItemTotal(i.unit, i.unit_price), 0)

  const vatAmt = subtotal * ((parseFloat(vatRate) || 0) / 100)
  const discAmt = parseFloat(discountAmount) || 0
  const total = subtotal + vatAmt - discAmt

  // ── Line item helpers ──────────────────────────────────────

  const updateItem = (key: string, field: keyof ItemForm, value: string) =>
    setLineItems(prev => prev.map(i => i._key === key ? { ...i, [field]: value } : i))

  const removeItem = (key: string) =>
    setLineItems(prev => prev.filter(i => i._key !== key))

  // ── Submit ─────────────────────────────────────────────────

  const handlePreview = async () => {
    if (!user) return
    if (!isBusinessProfileComplete(profile)) {
      setShowProfilePrompt(true)
      return
    }
    if (!clientName.trim()) { showAlert('Required', 'Client name is required'); return }
    if (documentType !== 'receipt' && lineItems.every(i => !i.description.trim())) {
      showAlert('Required', 'Add at least one line item'); return
    }
    if (!isValidDate(issueDate)) { showAlert('Invalid date', 'Issue date must be in YYYY-MM-DD format'); return }
    if (dueDate && !isValidDate(dueDate)) { showAlert('Invalid date', 'Due date must be in YYYY-MM-DD format'); return }
    if (validUntil && !isValidDate(validUntil)) { showAlert('Invalid date', 'Valid until must be in YYYY-MM-DD format'); return }
    if (documentType === 'receipt' && !isValidDate(paidDate)) { showAlert('Invalid date', 'Date paid must be in YYYY-MM-DD format'); return }

    setSaving(true)

    let clientId = selectedClientId
    if (!clientId) {
      const { data: newClient, error: clientErr } = await createClient({
        user_id: user.id,
        name: clientName.trim(),
        email: clientEmail || null,
        phone: clientPhone || null,
        address: clientAddress || null,
      })
      if (clientErr) { setSaving(false); showAlert('Error', clientErr.message); return }
      clientId = newClient!.id
    }

    const recipient = {
      client_id: clientId,
      name: clientName.trim(),
      email: clientEmail || null,
      phone: clientPhone || null,
      address: clientAddress || null,
      tax_id: clientTaxId.trim() || null,
    }

    const lineItemsPayload = documentType === 'receipt'
      ? readonlyItems.map((li, i) => ({
          position: i + 1,
          description: li.description,
          quantity: li.quantity,
          unit: li.unit,
          unit_price: li.unit_price,
          total_price: li.total_price,
        }))
      : lineItems
          .filter(i => i.description.trim())
          .map((i, idx) => {
            const { quantity, unit } = parseUnitField(i.unit)
            const price = parseFloat(i.unit_price) || 0
            return {
              position: idx + 1,
              description: i.description.trim(),
              quantity,
              unit,
              unit_price: price,
              total_price: quantity * price,
            }
          })

    const bankDetails =
      bankName.trim()
        ? {
            bank_name: bankName,
            account_name: accountName,
            account_number: accountNumber,
            sort_code: sortCode.trim() || null,
          }
        : undefined

    const documentFields = {
      issue_date: issueDate || today(),
      due_date: dueDate || null,
      valid_until: validUntil || null,
      paid_date: documentType === 'receipt' ? (paidDate || today()) : null,
      payment_method: documentType === 'receipt' ? paymentMethod : null,
      payment_reference: documentType === 'receipt' ? (paymentRef || null) : null,
      notes: notes || null,
      terms: terms || null,
      subtotal,
      vat_rate: vatRate ? parseFloat(vatRate) : null,
      vat_amount: vatAmt || null,
      discount_amount: discAmt || null,
      total_amount: total,
    }

    if (editDocumentId) {
      const { error } = await updateDocumentFull(editDocumentId, {
        document: documentFields,
        recipient,
        lineItems: lineItemsPayload,
        bankDetails,
      })
      setSaving(false)
      if (error) { showAlert('Error', error.message); return }
      if (profile?.logo_url) {
        await updateDocumentSenderLogo(editDocumentId, profile.logo_url)
      }
      navigation.navigate('DocumentPreview', { documentId: editDocumentId })
      return
    }

    if (parentId) {
      const { data: newDoc, error: convertErr } = await convertDocument(parentId, {
        user_id: user.id,
        document_type: documentType,
        template_id: templateId,
        status: 'draft',
        currency: profile?.currency ?? 'NGN',
        use_signature: false,
        ...documentFields,
      } as any)
      if (convertErr) { setSaving(false); showAlert('Error', convertErr.message); return }

      const newId = (newDoc as any).id
      const { error: updateErr } = await updateDocumentFull(newId, {
        document: { ...documentFields, template_id: templateId },
        recipient,
        lineItems: lineItemsPayload,
        bankDetails,
      })
      setSaving(false)
      if (updateErr) { showAlert('Error', updateErr.message); return }
      navigation.navigate('DocumentPreview', { documentId: newId })
      return
    }

    const payload = {
      document: {
        ...documentFields,
        user_id: user.id,
        template_id: templateId,
        document_type: documentType,
        status: 'draft' as const,
        currency: profile?.currency ?? 'NGN',
        use_signature: false,
        parent_id: parentId ?? null,
      },
      sender: {
        business_name: profile?.business_name ?? user.email ?? 'My Business',
        email: profile?.email ?? user.email ?? '',
        address: profile?.address ?? null,
        phone: profile?.phone ?? null,
        logo_url: profile?.logo_url ?? null,
        tax_id: profile?.tax_id ?? null,
        signature_url: profile?.signature_url ?? null,
      },
      recipient,
      lineItems: lineItemsPayload,
      bankDetails,
    }

    const { data, error } = await createDocument(payload as any)
    setSaving(false)

    if (error) { showAlert('Error', error.message); return }
    navigation.navigate('DocumentPreview', { documentId: (data as any).id })
  }

  // ── Render helpers ─────────────────────────────────────────

  const currencySymbol = symbolFor(profile?.currency)

  const formatCurrency = (n: number) =>
    `${currencySymbol}${n.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`

  if (loadingInit) {
    return (
      <SafeAreaView style={s.safe}>
        <Loader style={{ flex: 1 }} />
      </SafeAreaView>
    )
  }

  const title = editDocumentId
    ? `Edit ${documentType.charAt(0).toUpperCase()}${documentType.slice(1)}`
    : DOC_TITLE[documentType]
  const conversionSub = parentId ? (documentType === 'receipt' ? 'Converted from invoice' : 'Converted from estimate') : null

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {/* Nav bar */}
      <View style={s.navBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={{ padding: 4 }}>
          <ChevronLeft size={22} color="#64748B" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.navTitle}>{title}</Text>
          {conversionSub && <Text style={s.navSub}>{conversionSub}</Text>}
        </View>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* FROM */}
          <SectionHead title="From" badge="auto-filled" />
          <View style={s.inp}>
            <Text style={s.inpText}>{profile?.business_name ?? user?.email ?? 'Your business'}</Text>
          </View>
          {profile?.address && (
            <View style={[s.inp, { marginTop: 6 }]}>
              <Text style={s.inpSubText}>{profile.address} · {profile.email}</Text>
            </View>
          )}

          {/* TO */}
          <SectionHead title="To (client)" badge={carriedOver ? 'carried over' : undefined} />
          <View style={s.field}>
            <View style={s.fieldLabelRow}>
              <Text style={s.fieldLabel}>Client name</Text>
              <TouchableOpacity style={s.pickClientBtn} onPress={openClientPicker}>
                <Users size={12} color="#4F46E5" />
                <Text style={s.pickClientText}>Choose existing</Text>
              </TouchableOpacity>
            </View>
            <TextInput style={s.inpEdit} placeholder="Client name" value={clientName} onChangeText={onChangeClientName} placeholderTextColor="#94A3B8" />
          </View>
          {clientSuggestions.length > 0 && (
            <View style={s.suggestBox}>
              {clientSuggestions.map(c => (
                <TouchableOpacity key={c.id} style={s.suggestRow} onPress={() => pickClient(c)}>
                  <Text style={s.suggestName}>{c.name}</Text>
                  {c.email && <Text style={s.suggestSub}>{c.email}</Text>}
                </TouchableOpacity>
              ))}
            </View>
          )}
          <View style={s.row2}>
            <View style={{ flex: 1 }}>
              <Text style={s.fieldLabel}>Email</Text>
              <TextInput style={s.inpEdit} placeholder="Email" value={clientEmail} onChangeText={setClientEmail} keyboardType="email-address" autoCapitalize="none" placeholderTextColor="#94A3B8" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.fieldLabel}>Phone</Text>
              <TextInput style={s.inpEdit} placeholder="Phone" value={clientPhone} onChangeText={setClientPhone} keyboardType="phone-pad" placeholderTextColor="#94A3B8" />
            </View>
          </View>
          <TextInput style={[s.inpEdit, { marginTop: 6 }]} placeholder="Address (optional)" value={clientAddress} onChangeText={setClientAddress} placeholderTextColor="#94A3B8" />

          {/* DOCUMENT INFO */}
          <SectionHead title="Document info" />
          <View style={s.row2}>
            <View style={{ flex: 1 }}>
              <DateField label="Issue date" value={issueDate} onChange={setIssueDate} />
            </View>
            {documentType === 'invoice' && (
              <View style={{ flex: 1 }}>
                <DateField label="Due date" value={dueDate} onChange={setDueDate} minimumDate={parseIsoDate(issueDate)} />
              </View>
            )}
            {documentType === 'estimate' && (
              <View style={{ flex: 1 }}>
                <DateField label="Valid until" value={validUntil} onChange={setValidUntil} minimumDate={parseIsoDate(issueDate)} />
              </View>
            )}
          </View>

          {/* PAYMENT (receipt only) */}
          {documentType === 'receipt' && (
            <>
              <SectionHead title="Payment details" />
              <DateField label="Date paid" value={paidDate} onChange={setPaidDate} />
              <Text style={s.fieldLabel}>Method</Text>
              <View style={s.methodChips}>
                {PAYMENT_METHODS.map(m => (
                  <TouchableOpacity
                    key={m}
                    style={[s.methodChip, paymentMethod === m && s.methodChipActive]}
                    onPress={() => setPaymentMethod(m)}
                  >
                    <Text style={[s.methodChipText, paymentMethod === m && s.methodChipTextActive]}>{m}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Field label="Reference / transaction no.">
                <TextInput style={s.inpEdit} placeholder="e.g. TRX-00123456" value={paymentRef} onChangeText={setPaymentRef} placeholderTextColor="#94A3B8" />
              </Field>
            </>
          )}

          {/* LINE ITEMS */}
          {documentType !== 'receipt' ? (
            <>
              <SectionHead title="Line items" badge={carriedOver ? 'carried over' : undefined} />
              {lineItems.map((item, idx) => {
                const unitBad = hasTextBeforeNumber(item.unit)
                const priceBad = hasNoLeadingNumber(item.unit_price)
                return (
                  <View key={item._key} style={s.lineItem}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                      <TextInput
                        style={[s.inpEdit, { flex: 1, marginRight: 8 }]}
                        placeholder={`Item ${idx + 1} description`}
                        value={item.description}
                        onChangeText={v => updateItem(item._key, 'description', v)}
                        placeholderTextColor="#94A3B8"
                      />
                      {lineItems.length > 1 && (
                        <TouchableOpacity onPress={() => removeItem(item._key)} style={{ paddingTop: 10 }}>
                          <Trash2 size={16} color="#94A3B8" />
                        </TouchableOpacity>
                      )}
                    </View>
                    <View style={s.row3}>
                      <View style={{ flex: 1 }}>
                        <Text style={s.fieldLabel}>Unit</Text>
                        <TextInput
                          style={[s.inpEdit, unitBad && s.inpEditError]}
                          placeholder="e.g. 4, kg, hrs"
                          value={item.unit}
                          onChangeText={v => updateItem(item._key, 'unit', v)}
                          placeholderTextColor="#94A3B8"
                        />
                        {unitBad && <Text style={s.fieldError}>Start with a number</Text>}
                      </View>
                      <View style={{ flex: 1.2 }}>
                        <Text style={s.fieldLabel}>Unit price</Text>
                        <TextInput
                          style={[s.inpEdit, priceBad && s.inpEditError]}
                          placeholder="0.00"
                          value={item.unit_price}
                          onChangeText={v => updateItem(item._key, 'unit_price', v)}
                          keyboardType="decimal-pad"
                          placeholderTextColor="#94A3B8"
                        />
                        {priceBad && <Text style={s.fieldError}>Start with a number</Text>}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={s.fieldLabel}>Total</Text>
                        <View style={[s.inpEdit, { justifyContent: 'center' }]}>
                          <Text style={[s.inpText, { color: '#4F46E5' }]}>
                            {item.unit && item.unit_price
                              ? `${currencySymbol}${lineItemTotal(item.unit, item.unit_price).toLocaleString()}`
                              : '—'}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                )
              })}
              <TouchableOpacity style={s.addItem} onPress={() => setLineItems(prev => [...prev, newItem()])}>
                <Text style={s.addItemText}>+ Add item</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <SectionHead title="Items" badge="carried over" />
              {readonlyItems.map(li => (
                <View key={li.id} style={s.readonlyItem}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.readonlyDesc}>{li.description}</Text>
                    <Text style={s.readonlySub}>{formatUnitField(li.unit, li.quantity)} @ {currencySymbol}{li.unit_price.toLocaleString()}</Text>
                  </View>
                  <Text style={s.readonlyAmount}>{currencySymbol}{li.total_price.toLocaleString()}</Text>
                </View>
              ))}
            </>
          )}

          {/* TAX & DISCOUNT (invoice only) */}
          {documentType === 'invoice' && (
            <>
              <SectionHead title="Tax & discount" />
              <View style={s.row2}>
                <View style={{ flex: 1 }}>
                  <Text style={s.fieldLabel}>VAT (%)</Text>
                  <TextInput style={s.inpEdit} placeholder="0.00" value={vatRate} onChangeText={setVatRate} keyboardType="decimal-pad" placeholderTextColor="#94A3B8" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.fieldLabel}>Discount ({currencySymbol})</Text>
                  <TextInput style={s.inpEdit} placeholder="0.00" value={discountAmount} onChangeText={setDiscountAmount} keyboardType="decimal-pad" placeholderTextColor="#94A3B8" />
                </View>
              </View>
            </>
          )}

          {/* BANK DETAILS (invoice only) */}
          {(documentType === 'invoice') && (
            <>
              <SectionHead title="Bank details" />
              <Field label="Bank name">
                <TextInput style={s.inpEdit} placeholder="e.g. Zenith Bank" value={bankName} onChangeText={setBankName} placeholderTextColor="#94A3B8" />
              </Field>
              <Field label="Account name">
                <TextInput style={s.inpEdit} placeholder="Account name" value={accountName} onChangeText={setAccountName} placeholderTextColor="#94A3B8" />
              </Field>
              <View style={s.row2}>
                <View style={{ flex: 1 }}>
                  <Text style={s.fieldLabel}>Account no.</Text>
                  <TextInput style={s.inpEdit} placeholder="0123456789" value={accountNumber} onChangeText={setAccountNumber} keyboardType="number-pad" placeholderTextColor="#94A3B8" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.fieldLabel}>Sort code (optional)</Text>
                  <TextInput style={s.inpEdit} placeholder="00-00-00" value={sortCode} onChangeText={setSortCode} placeholderTextColor="#94A3B8" />
                </View>
              </View>
            </>
          )}

          {/* SUMMARY */}
          <SectionHead title="Summary" />
          <View style={s.summaryBox}>
            <SummaryRow label="Subtotal" value={formatCurrency(subtotal)} />
            {vatRate ? <SummaryRow label={`VAT (${vatRate}%)`} value={formatCurrency(vatAmt)} /> : null}
            {discountAmount ? <SummaryRow label="Discount" value={`-${formatCurrency(discAmt)}`} /> : null}
            <View style={s.divider} />
            <SummaryRow label={documentType === 'receipt' ? 'Amount paid' : 'Total'} value={formatCurrency(total)} accent />
          </View>

          {/* NOTES */}
          <SectionHead title="Notes" />
          <TextInput
            style={[s.inpEdit, { height: 72, textAlignVertical: 'top', paddingTop: 10 }]}
            placeholder={documentType === 'receipt' ? 'Thank you message or notes...' : 'Add a note for your client...'}
            value={notes}
            onChangeText={setNotes}
            multiline
            placeholderTextColor="#94A3B8"
          />

          {documentType !== 'receipt' && (
            <>
              <SectionHead title="Terms & conditions" />
              <TextInput
                style={[s.inpEdit, { height: 72, textAlignVertical: 'top', paddingTop: 10 }]}
                placeholder="Payment terms, late fees, warranty..."
                value={terms}
                onChangeText={setTerms}
                multiline
                placeholderTextColor="#94A3B8"
              />
            </>
          )}

          <View style={{ height: 90 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* CTA */}
      <View style={s.cta}>
        <TouchableOpacity style={[s.ctaBtn, saving && { opacity: 0.6 }]} onPress={handlePreview} disabled={saving}>
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={s.ctaBtnText}>{editDocumentId ? 'Save changes' : `Preview ${documentType}`}</Text>}
        </TouchableOpacity>
      </View>

      {/* Client picker sheet */}
      <Modal visible={showClientPicker} transparent animationType="slide" onRequestClose={() => setShowClientPicker(false)}>
        <Pressable style={s.pickerBackdrop} onPress={() => setShowClientPicker(false)}>
          <Pressable style={s.pickerSheet} onPress={() => {}}>
            <View style={s.pickerHandle} />
            <Text style={s.pickerTitle}>Choose a client</Text>
            <View style={s.pickerSearchRow}>
              <Search size={14} color="#94A3B8" />
              <TextInput
                style={s.pickerSearchInput}
                placeholder="Search clients…"
                placeholderTextColor="#94A3B8"
                value={clientPickerSearch}
                onChangeText={setClientPickerSearch}
                autoCorrect={false}
              />
            </View>
            {loadingClients ? (
              <Loader size={0.5} style={{ paddingVertical: 24 }} />
            ) : filteredPickerClients.length === 0 ? (
              <Text style={s.pickerEmpty}>
                {allClients.length === 0 ? 'No saved clients yet' : 'No matches'}
              </Text>
            ) : (
              <ScrollView style={s.pickerList} keyboardShouldPersistTaps="handled">
                {filteredPickerClients.map(c => (
                  <TouchableOpacity key={c.id} style={s.pickerRow} onPress={() => selectFromPicker(c)}>
                    <Text style={s.pickerRowName}>{c.name}</Text>
                    {c.email && <Text style={s.pickerRowSub}>{c.email}</Text>}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      <BusinessProfileSetupModal
        open={showProfilePrompt}
        onSkip={() => setShowProfilePrompt(false)}
        onClose={() => setShowProfilePrompt(false)}
        onSetup={goToBusinessProfile}
        title="Please fill your business profile"
        description={`Please set up your business name and logo before creating this ${documentType}. We'll auto-fill them on every estimate, invoice and receipt.`}
      />
    </SafeAreaView>
  )
}

function SummaryRow({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <View style={s.summaryRow}>
      <Text style={[s.summaryLabel, accent && { fontWeight: '700', color: '#0F172A' }]}>{label}</Text>
      <Text style={[s.summaryValue, accent && { fontWeight: '700', color: '#4F46E5', fontSize: 15 }]}>{value}</Text>
    </View>
  )
}

function AutoBadge({ label }: { label: string }) {
  return <View style={s.badge}><Text style={s.badgeText}>{label}</Text></View>
}

function SectionHead({ title, badge }: { title: string; badge?: string }) {
  return (
    <View style={s.sectionHead}>
      <Text style={s.sectionTitle}>{title}</Text>
      {badge && <AutoBadge label={badge} />}
    </View>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={s.field}>
      <Text style={s.fieldLabel}>{label}</Text>
      {children}
    </View>
  )
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8FAFC' },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 10,
  },
  navTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  navSub: { fontSize: 11, color: '#10B981', fontWeight: '500' },
  scroll: { padding: 16, paddingTop: 12 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18, marginBottom: 10 },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: '#0F172A', textTransform: 'uppercase', letterSpacing: 0.4 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, backgroundColor: '#EEF2FF', borderRadius: 10 },
  badgeText: { fontSize: 9, color: '#4F46E5', fontWeight: '600' },
  field: { marginBottom: 8 },
  fieldLabel: { fontSize: 12, color: '#64748B', fontWeight: '500', marginBottom: 5 },
  fieldLabelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 },
  pickClientBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pickClientText: { fontSize: 11, color: '#4F46E5', fontWeight: '600' },
  inp: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inpEdit: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    height: 42,
    fontSize: 14,
    color: '#0F172A',
  },
  inpEditError: { borderColor: '#EF4444' },
  fieldError: { fontSize: 11, color: '#EF4444', marginTop: 4 },
  inpText: { fontSize: 13, color: '#0F172A' },
  inpSubText: { fontSize: 11, color: '#64748B' },
  suggestBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: -4,
    marginBottom: 8,
    overflow: 'hidden',
  },
  suggestRow: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  suggestName: { fontSize: 13, fontWeight: '600', color: '#0F172A' },
  suggestSub: { fontSize: 11, color: '#64748B', marginTop: 1 },
  row2: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  row3: { flexDirection: 'row', gap: 8 },
  methodChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  methodChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  methodChipActive: { backgroundColor: '#EEF2FF', borderColor: '#4F46E5', borderWidth: 1.5 },
  methodChipText: { fontSize: 12, color: '#64748B', fontWeight: '500' },
  methodChipTextActive: { color: '#3730A3', fontWeight: '600' },
  lineItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 10,
    marginBottom: 8,
  },
  addItem: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    marginBottom: 8,
  },
  addItemText: { fontSize: 13, color: '#4F46E5', fontWeight: '600' },
  readonlyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginBottom: 8,
  },
  readonlyDesc: { fontSize: 13, fontWeight: '500', color: '#0F172A' },
  readonlySub: { fontSize: 11, color: '#64748B', marginTop: 2 },
  readonlyAmount: { fontSize: 13, fontWeight: '600', color: '#4F46E5' },
  summaryBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 6,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryLabel: { fontSize: 13, color: '#64748B' },
  summaryValue: { fontSize: 13, color: '#0F172A' },
  divider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 4 },
  cta: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  ctaBtn: {
    backgroundColor: '#4F46E5',
    borderRadius: 12,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaBtnText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF', textTransform: 'capitalize' },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'flex-end',
  },
  pickerSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 16,
    paddingBottom: 32,
    maxHeight: '75%',
  },
  pickerHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#E2E8F0',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 16,
  },
  pickerTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 12 },
  pickerSearchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
    marginBottom: 12,
  },
  pickerSearchInput: { flex: 1, fontSize: 14, color: '#0F172A' },
  pickerEmpty: { fontSize: 13, color: '#94A3B8', textAlign: 'center', paddingVertical: 24 },
  pickerList: { maxHeight: 360 },
  pickerRow: {
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  pickerRowName: { fontSize: 14, fontWeight: '600', color: '#0F172A' },
  pickerRowSub: { fontSize: 12, color: '#64748B', marginTop: 1 },
})
