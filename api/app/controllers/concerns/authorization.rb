module Authorization
  private

  def require_admin
    render_error :forbidden, "forbidden", "Admin access is required" unless current_account.admin?
  end
end
