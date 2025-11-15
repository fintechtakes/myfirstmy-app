# Electrician Help Platform

A simple web application where clients can report electrical problems, upload photos, and schedule consultations with electricians.

## Features

- **User Authentication**: Sign up and sign in with email/password
- **Request Creation**: Users can create requests with:
  - Problem title and description
  - Photo uploads (up to 5 images)
  - Preferred time to schedule a call
- **Dashboard**: View all your requests with status and previews
- **Admin Panel**: Admins can view all requests, see photos, and schedule call times
- **Email Notifications**: (To be configured) Admins receive email when new requests are created

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Variables

Create a `.env.local` file in the root directory:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Supabase Database Setup

Run these SQL commands in your Supabase SQL Editor:

```sql
-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  role TEXT CHECK (role IN ('client', 'admin')) DEFAULT 'client',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create requests table
CREATE TABLE IF NOT EXISTS requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT CHECK (status IN ('pending', 'scheduled', 'completed', 'cancelled')) DEFAULT 'pending',
  preferred_time TIMESTAMPTZ,
  scheduled_time TIMESTAMPTZ,
  image_urls TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create messages table (for future use)
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID REFERENCES requests(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  text TEXT,
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 4. Supabase Storage Setup

1. Go to **Storage** in your Supabase dashboard
2. Click **New bucket**
3. Name it: `request-images`
4. Make it **Public** (or configure RLS policies)
5. Add these RLS policies:

```sql
-- Allow authenticated users to upload
CREATE POLICY "Allow authenticated uploads"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'request-images');

-- Allow public read access
CREATE POLICY "Allow public read"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'request-images');
```

### 5. Set Admin Role

To make yourself an admin, run this SQL (replace `your-user-id` with your actual user ID):

```sql
UPDATE profiles 
SET role = 'admin' 
WHERE id = 'your-user-id';
```

To find your user ID:
1. Sign up/login to the app
2. Check the `profiles` table in Supabase
3. Copy your user ID

### 6. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Email Notifications (Optional)

To set up email notifications when new requests are created, you can:

1. Use Supabase Edge Functions with a service like Resend or SendGrid
2. Use a database trigger to send emails
3. Integrate with a service like Zapier or Make.com

Example trigger (requires email service setup):

```sql
-- This is a placeholder - you'll need to implement the email sending logic
CREATE OR REPLACE FUNCTION notify_new_request()
RETURNS TRIGGER AS $$
BEGIN
  -- Send email notification here
  -- You can use Supabase Edge Functions or external services
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_new_request
AFTER INSERT ON requests
FOR EACH ROW
EXECUTE FUNCTION notify_new_request();
```

## Project Structure

```
app/
  ├── layout.tsx          # Root layout
  ├── page.tsx            # Landing page
  ├── auth/
  │   └── page.tsx        # Sign in/Sign up
  ├── dashboard/
  │   └── page.tsx        # User dashboard
  ├── new-request/
  │   └── page.tsx        # Create new request form
  ├── requests/
  │   └── [id]/
  │       └── page.tsx    # Request detail page
  └── admin/
      └── requests/
          └── page.tsx    # Admin panel

lib/
  ├── supabaseClient.ts   # Supabase client configuration
  └── storage.ts          # Image upload utilities
```

## Tech Stack

- **Next.js 14+** with App Router
- **TypeScript**
- **Supabase** (Auth, Database, Storage)
- **Tailwind CSS**

## Testing Checklist

- [ ] Sign up as a new user
- [ ] Create a request with photos
- [ ] View request in dashboard
- [ ] View request details
- [ ] Set admin role in database
- [ ] Access admin panel
- [ ] View all requests as admin
- [ ] Schedule a time for a request
- [ ] Update request status

## Troubleshooting

**Images not uploading?**
- Check that the `request-images` bucket exists and is public
- Verify RLS policies are set correctly
- Check browser console for errors

**Can't access admin panel?**
- Make sure your profile role is set to 'admin' in the database
- Check that you're logged in with the correct account

**Authentication errors?**
- Verify your Supabase URL and anon key in `.env.local`
- Check that the `profiles` table exists and has the correct structure
