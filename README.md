# TaskFlow - Task Management System

TaskFlow is a simple web application that helps you organize, track, and manage your daily tasks. You can create tasks, edit them, set priorities, change their status, search and filter them, and watch your progress on a dashboard.

**Live website:** _(add your Vercel link here after deployment)_

## Features

**Dashboard**
- Total, Completed, Pending, In Progress, and Overdue task counts
- Task completion percentage
- Task status doughnut chart
- Recent tasks
- Upcoming and overdue tasks

**Task Management**
- Add, edit, and delete tasks
- View all tasks in a table
- Search tasks by title
- Filter tasks by status and priority
- Update a task's status quickly

## Technologies Used

- HTML5
- CSS3
- Vanilla JavaScript
- Supabase (PostgreSQL database)
- Lucide Icons
- GitHub (code storage)
- Vercel (free hosting)

## Project Structure

```
TaskFlow/
- index.html          The page structure
- style.css           The design
- script.js           The program logic
- supabaseClient.js   The connection to Supabase
- package.json        Project information
- .gitignore          Files that Git should not upload
- README.md           This file
```

## How to Run Locally

1. Download or clone this repository.
2. Open the folder in Visual Studio Code.
3. Install the **Live Server** extension.
4. Right-click `index.html` and choose **Open with Live Server**.

## Database Setup (Supabase)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run:

```sql
CREATE TABLE IF NOT EXISTS public.tasks (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title       text NOT NULL,
  description text,
  status      text NOT NULL DEFAULT 'Pending'
              CHECK (status IN ('Pending', 'In Progress', 'Completed')),
  priority    text NOT NULL DEFAULT 'Medium'
              CHECK (priority IN ('Low', 'Medium', 'High')),
  due_date    date,
  created_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read tasks"   ON public.tasks;
DROP POLICY IF EXISTS "Public can add tasks"    ON public.tasks;
DROP POLICY IF EXISTS "Public can update tasks" ON public.tasks;
DROP POLICY IF EXISTS "Public can delete tasks" ON public.tasks;

CREATE POLICY "Public can read tasks"   ON public.tasks FOR SELECT TO anon USING (true);
CREATE POLICY "Public can add tasks"    ON public.tasks FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Public can update tasks" ON public.tasks FOR UPDATE TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Public can delete tasks" ON public.tasks FOR DELETE TO anon USING (true);

GRANT USAGE ON SCHEMA public TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO anon;
```

3. Open `supabaseClient.js` and replace the project URL and the **publishable key** (`sb_publishable_...`) with your own.

## Security Notice

This is a practice project that uses public anonymous access. Anyone who has the website link may be able to view, add, edit, or delete tasks.

- Do not store private or sensitive information in TaskFlow.
- Only the public **publishable** key is used in the frontend code.
- Never put a secret key or `service_role` key in this project.

## Updating the Website

After you change the code, run these commands. Vercel will automatically publish the newest version.

```
git add .
git commit -m "Update TaskFlow"
git push
```

## Author

Programmed by Salino