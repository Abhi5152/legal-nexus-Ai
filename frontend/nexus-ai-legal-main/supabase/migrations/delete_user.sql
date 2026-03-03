-- Create a function to allow users to delete their own account
-- This must be SECURITY DEFINER to access auth.users
create or replace function delete_user()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Delete the user from auth.users. 
  -- This will cascade to public tables (profiles, cases, etc.) based on foreign key constraints.
  
  -- Check if user is authenticated
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  -- Delete from auth.users
  delete from auth.users where id = auth.uid();
end;
$$;

-- Revoke execute from public to be safe
revoke execute on function delete_user from public;

-- Grant execute to authenticated users so they can call it
grant execute on function delete_user to authenticated;
