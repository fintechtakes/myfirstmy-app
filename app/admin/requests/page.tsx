'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'

interface Request {
  id: string
  title: string
  description: string | null
  status: string
  preferred_time: string | null
  scheduled_time: string | null
  image_urls: string[] | null
  created_at: string
  user_id: string
}

interface Profile {
  id: string
  full_name: string | null
  role: string
  email?: string
}

export default function AdminRequestsPage() {
  const [requests, setRequests] = useState<Request[]>([])
  const [profiles, setProfiles] = useState<Record<string, Profile>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<Record<string, boolean>>({})
  const router = useRouter()

  useEffect(() => {
    checkAdminAndFetchData()
  }, [])

  async function checkAdminAndFetchData() {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/auth')
        return
      }

      // Check if user is admin
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      if (profileError) throw profileError

      if (profile.role !== 'admin') {
        alert('Access denied. Admin only.')
        router.push('/dashboard')
        return
      }

      // Fetch all requests
      const { data: requestsData, error: requestsError } = await supabase
        .from('requests')
        .select('*')
        .order('created_at', { ascending: false })

      if (requestsError) throw requestsError

      setRequests(requestsData || [])

      // Fetch all profiles to get user info
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('*')

      if (profilesError) throw profilesError

      const profilesMap: Record<string, Profile> = {}
      profilesData?.forEach((p) => {
        profilesMap[p.id] = p
      })

      // Note: To get emails, you'd need to use a server-side function or store emails in profiles
      // For now, we'll just use the profile data

      setProfiles(profilesMap)
    } catch (err: any) {
      console.error('Error:', err)
      alert('Error loading data: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  async function updateRequest(requestId: string, field: 'status' | 'scheduled_time', value: string) {
    setSaving((prev) => ({ ...prev, [requestId]: true }))

    try {
      const updateValue = field === 'scheduled_time' && value 
        ? new Date(value).toISOString() 
        : value || null

      const { error } = await supabase
        .from('requests')
        .update({ [field]: updateValue })
        .eq('id', requestId)

      if (error) throw error

      // Update local state
      setRequests((prev) =>
        prev.map((req) =>
          req.id === requestId ? { ...req, [field]: updateValue } : req
        )
      )
    } catch (err: any) {
      alert('Error updating request: ' + err.message)
    } finally {
      setSaving((prev) => ({ ...prev, [requestId]: false }))
    }
  }

  function getLocalDateTimeString(dateString: string | null) {
    if (!dateString) return ''
    const date = new Date(dateString)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hours = String(date.getHours()).padStart(2, '0')
    const minutes = String(date.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day}T${hours}:${minutes}`
  }

  function formatDate(dateString: string | null) {
    if (!dateString) return 'Not set'
    return new Date(dateString).toLocaleString()
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800'
      case 'scheduled':
        return 'bg-blue-100 text-blue-800'
      case 'completed':
        return 'bg-green-100 text-green-800'
      case 'cancelled':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-600">Loading...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-8 bg-gray-50">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Admin - All Requests</h1>
          <Link
            href="/dashboard"
            className="text-blue-600 hover:text-blue-700 font-medium"
          >
            ← Back to Dashboard
          </Link>
        </div>

        {requests.length === 0 ? (
          <div className="bg-white p-8 rounded-lg shadow text-center">
            <p className="text-gray-600">No requests found.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((request) => {
              const profile = profiles[request.user_id]
              const isSaving = saving[request.id]

              return (
                <div
                  key={request.id}
                  className="bg-white p-6 rounded-lg shadow"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900 mb-2">
                        {request.title}
                      </h2>
                      {request.description && (
                        <p className="text-gray-600 text-sm mb-3">{request.description}</p>
                      )}
                      
                      {request.image_urls && request.image_urls.length > 0 && (
                        <div className="mb-4">
                          <p className="text-sm font-medium text-gray-700 mb-2">
                            Photos ({request.image_urls.length})
                          </p>
                          <div className="grid grid-cols-3 gap-2">
                            {request.image_urls.map((url, index) => (
                              <div
                                key={index}
                                className="aspect-square rounded-lg overflow-hidden border-2 border-gray-300 cursor-pointer hover:opacity-80 transition-opacity"
                                onClick={() => window.open(url, '_blank')}
                              >
                                <img
                                  src={url}
                                  alt={`Problem photo ${index + 1}`}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="space-y-1 text-sm text-gray-500">
                        <p>
                          <span className="font-medium">Client:</span> {profile?.email || profile?.full_name || request.user_id}
                        </p>
                        <p>
                          <span className="font-medium">Created:</span> {formatDate(request.created_at)}
                        </p>
                        <p>
                          <span className="font-medium">Preferred Time:</span> {formatDate(request.preferred_time)}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Status
                        </label>
                        <select
                          value={request.status}
                          onChange={(e) => updateRequest(request.id, 'status', e.target.value)}
                          disabled={isSaving}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                        >
                          <option value="pending">Pending</option>
                          <option value="scheduled">Scheduled</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Scheduled Time
                        </label>
                        <input
                          type="datetime-local"
                          value={getLocalDateTimeString(request.scheduled_time)}
                          onChange={(e) => {
                            const newValue = e.target.value
                            setRequests((prev) =>
                              prev.map((req) =>
                                req.id === request.id
                                  ? { ...req, scheduled_time: newValue ? new Date(newValue).toISOString() : null }
                                  : req
                              )
                            )
                          }}
                          onBlur={(e) => updateRequest(request.id, 'scheduled_time', e.target.value)}
                          disabled={isSaving}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                        />
                        {isSaving && (
                          <p className="text-xs text-gray-500 mt-1">Saving...</p>
                        )}
                        <p className="text-xs text-gray-500 mt-1">
                          Set the scheduled time for the call
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
